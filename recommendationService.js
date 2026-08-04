// ================================================================
// recommendationService.js
// ================================================================
// Handles ALL server-side logic for the personalised recommendation
// system:
//   1. saveRecommendations()  — store new recs after each submission
//   2. getPersonalisedRecs()  — fetch ranked recs for a user
//   3. handleFeedback()       — action / dismiss / snooze
//   4. updateProfile()        — keep user profile in sync
//   5. getPersonalisationContext() — read profile to adjust engine
// ================================================================

import RecommendationEngine from "./recommendationEngine.js";

// ----------------------------------------------------------------
// Utility: generate a stable slug key for a recommendation.
// This is used for the UNIQUE constraint so we never duplicate.
// ----------------------------------------------------------------
function makeRecKey(activity, category, title) {
    return `${activity}__${category}__${title}`
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/_+/g, "_")
        .slice(0, 120);
}

// ----------------------------------------------------------------
// 1. saveRecommendations()
// Call this inside every POST route AFTER calculating CF.
//
// Parameters:
//   db          — your pg.Client instance
//   userId      — req.session.userId
//   activity    — "travel" | "electricity" | "food" | "water" |
//                 "electronics" | "fashion"
//   inputData   — the same data object you pass to the engine
//   cfValue     — the numeric carbon footprint calculated (single number)
//
// Returns: Array of saved recommendation rows
// ----------------------------------------------------------------
export async function saveRecommendations(db, userId, activity, inputData, cfValue) {
    // Step A: generate fresh recommendations
    const freshRecs = RecommendationEngine.getRecommendations(activity, inputData);
    if (!freshRecs || freshRecs.length === 0) return [];

    // Step B: fetch user profile for personalisation context
    const profileRes = await db.query(
        `SELECT * FROM user_recommendation_profile WHERE user_id = $1`,
        [userId]
    );
    const profile = profileRes.rows[0] || null;
    const engagementTier = profile?.engagement_tier || "new";

    // Step C: get rolling average CF for this activity
    const avgField = `avg_cf_${activity}_30d`;
    const avgCF = profile ? parseFloat(profile[avgField] || 0) : 0;

    const savedRecs = [];

    for (const rec of freshRecs) {
        const recKey = makeRecKey(activity, rec.category, rec.title);

        // ── UPSERT into recommendations_log ──────────────────────
        // If this rec has been shown before: increment times_shown.
        // If new: insert fresh row.
        const upsertResult = await db.query(
            `INSERT INTO recommendations_log
                (user_id, activity, recommendation_key, category,
                 priority, title, message, action_text, times_shown,
                 cf_at_time, shown_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8, 1, $9, NOW())
             ON CONFLICT (user_id, activity, recommendation_key)
             DO UPDATE SET
                times_shown  = recommendations_log.times_shown + 1,
                cf_at_time   = EXCLUDED.cf_at_time,
                shown_at     = NOW(),
                -- update text in case copy changed
                message      = EXCLUDED.message,
                action_text  = EXCLUDED.action_text
             RETURNING *`,
            [
                userId,
                activity,
                recKey,
                rec.category,
                rec.priority,
                rec.title,
                rec.message,
                rec.action || null,
                cfValue || null
            ]
        );

        const savedRec = upsertResult.rows[0];
        savedRecs.push(savedRec);

        // ── Compute personalisation score ─────────────────────────
        const score = await db.query(
            `SELECT compute_recommendation_score($1,$2,$3,$4,$5) AS score`,
            [
                rec.priority,
                savedRec.times_shown,
                engagementTier,
                cfValue || null,
                avgCF || null
            ]
        );
        const computedScore = parseFloat(score.rows[0].score);

        // ── UPSERT into personalised_rec_queue ────────────────────
        // Only insert/update if not already actioned or dismissed.
        await db.query(
            `INSERT INTO personalised_rec_queue
                (user_id, rec_log_id, activity, priority,
                 recommendation_key, status, score,
                 queued_at, expires_at)
             VALUES ($1,$2,$3,$4,$5,'active',$6, NOW(), NOW() + INTERVAL '30 days')
             ON CONFLICT (user_id, recommendation_key)
             DO UPDATE SET
                score       = EXCLUDED.score,
                priority    = EXCLUDED.priority,
                expires_at  = EXCLUDED.expires_at,
                -- re-activate if it was snoozed and the problem persists
                status      = CASE
                    WHEN personalised_rec_queue.status IN ('actioned','dismissed')
                        THEN personalised_rec_queue.status   -- keep closed
                    ELSE 'active'
                END
             WHERE personalised_rec_queue.status NOT IN ('actioned','dismissed')`,
            [
                userId,
                savedRec.id,
                activity,
                rec.priority,
                recKey,
                computedScore
            ]
        );
    }

    // Step D: update user profile after saving
    await updateProfile(db, userId, activity, cfValue, inputData);

    return savedRecs;
}


// ----------------------------------------------------------------
// 2. getPersonalisedRecs()
// Fetch the ranked recommendation queue for a user.
//
// Options:
//   activity  — filter to one activity (optional)
//   limit     — max rows (default 10)
//   priority  — filter to "high" | "medium" | "low" (optional)
// ----------------------------------------------------------------
export async function getPersonalisedRecs(db, userId, options = {}) {
    const { activity, limit = 10, priority } = options;

    let query = `
        SELECT
            q.id            AS queue_id,
            q.activity,
            q.priority,
            q.score,
            q.status,
            q.queued_at,
            q.expires_at,
            rl.id           AS rec_log_id,
            rl.recommendation_key,
            rl.category,
            rl.title,
            rl.message,
            rl.action_text,
            rl.times_shown,
            rl.cf_at_time,
            rl.shown_at,
            rl.was_actioned,
            rl.was_dismissed
        FROM personalised_rec_queue q
        JOIN recommendations_log rl ON rl.id = q.rec_log_id
        WHERE q.user_id = $1
          AND q.status  = 'active'
          AND (q.snooze_until IS NULL OR q.snooze_until < NOW())
          AND q.expires_at > NOW()
    `;

    const params = [userId];
    let idx = 2;

    if (activity) {
        query += ` AND q.activity = $${idx}`;
        params.push(activity);
        idx++;
    }

    if (priority) {
        query += ` AND q.priority = $${idx}`;
        params.push(priority);
        idx++;
    }

    query += `
        ORDER BY q.score DESC,
                 CASE q.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END
        LIMIT $${idx}
    `;
    params.push(limit);

    const result = await db.query(query, params);
    return result.rows;
}


// ----------------------------------------------------------------
// 3. handleFeedback()
// Called when a user marks a recommendation as done/dismissed/snoozed.
//
// feedbackType: "actioned" | "dismissed" | "snoozed" | "re_opened"
// snoozeHours:  only relevant when feedbackType = "snoozed"
// ----------------------------------------------------------------
export async function handleFeedback(db, userId, recLogId, feedbackType, snoozeHours = 24) {
    // Verify ownership
    const ownerCheck = await db.query(
        `SELECT id FROM recommendations_log WHERE id = $1 AND user_id = $2`,
        [recLogId, userId]
    );
    if (ownerCheck.rows.length === 0) {
        throw new Error("Recommendation not found or access denied.");
    }

    const snoozeUntil = feedbackType === "snoozed"
        ? new Date(Date.now() + snoozeHours * 60 * 60 * 1000)
        : null;

    // Insert feedback event
    await db.query(
        `INSERT INTO recommendation_feedback
            (user_id, rec_log_id, feedback_type, feedback_at, snooze_until)
         VALUES ($1,$2,$3,NOW(),$4)`,
        [userId, recLogId, feedbackType, snoozeUntil]
    );

    // Update recommendations_log flags
    if (feedbackType === "actioned") {
        await db.query(
            `UPDATE recommendations_log
             SET was_actioned = TRUE, actioned_at = NOW()
             WHERE id = $1`,
            [recLogId]
        );
    } else if (feedbackType === "dismissed") {
        await db.query(
            `UPDATE recommendations_log
             SET was_dismissed = TRUE, dismissed_at = NOW()
             WHERE id = $1`,
            [recLogId]
        );
    }

    // Map feedback to queue status
    const queueStatus = {
        actioned:  "actioned",
        dismissed: "dismissed",
        snoozed:   "snoozed",
        re_opened: "active"
    }[feedbackType];

    await db.query(
        `UPDATE personalised_rec_queue
         SET status       = $1,
             snooze_until = $2
         WHERE rec_log_id = $3 AND user_id = $4`,
        [queueStatus, snoozeUntil, recLogId, userId]
    );

    // Update profile totals
    if (feedbackType === "actioned") {
        await db.query(
            `UPDATE user_recommendation_profile
             SET total_actioned = total_actioned + 1,
                 profile_updated_at = NOW()
             WHERE user_id = $1`,
            [userId]
        );
    } else if (feedbackType === "dismissed") {
        await db.query(
            `UPDATE user_recommendation_profile
             SET total_dismissed = total_dismissed + 1,
                 profile_updated_at = NOW()
             WHERE user_id = $1`,
            [userId]
        );
    }

    return { success: true, feedbackType, recLogId };
}


// ----------------------------------------------------------------
// 4. updateProfile()
// Keeps user_recommendation_profile in sync after each submission.
// Called internally by saveRecommendations().
// ----------------------------------------------------------------
export async function updateProfile(db, userId, activity, cfValue, inputData) {
    // Compute total submissions across all tables
    const subCounts = await db.query(
        `SELECT
            (SELECT COUNT(*) FROM travel_submissions      WHERE user_id=$1) AS travel,
            (SELECT COUNT(*) FROM electricity_submissions WHERE user_id=$1) AS electricity,
            (SELECT COUNT(*) FROM food_submissions        WHERE user_id=$1) AS food,
            (SELECT COUNT(*) FROM water_submissions       WHERE user_id=$1) AS water,
            (SELECT COUNT(*) FROM electronics_submissions WHERE user_id=$1) AS electronics,
            (SELECT COUNT(*) FROM fashion_submissions     WHERE user_id=$1) AS fashion`,
        [userId]
    );
    const c = subCounts.rows[0];
    const totalSubs = Object.values(c).reduce((a, b) => a + parseInt(b || 0), 0);

    // Compute rolling 30-day average CF for the current activity
    const cfAvgField = `avg_cf_${activity}_30d`;
    const cfTableMap = {
        travel:      "travel_data",
        electricity: "electricity_data",
        food:        "food_data",
        water:       "water_data",
        electronics: "electronics_data",
        fashion:     "fashion_data"
    };
    const cfDateField = activity === "food" ? "date" : "submission_date";
    const cfTable = cfTableMap[activity];

    const avgRes = await db.query(
        `SELECT AVG(total_cf) AS avg_cf
         FROM ${cfTable}
         WHERE user_id = $1
           AND ${cfDateField} >= CURRENT_DATE - INTERVAL '30 days'`,
        [userId]
    );
    const newAvgCF = avgRes.rows[0]?.avg_cf || null;

    // Derive behaviour flags from inputData
    const usesPublicTransport = inputData.transport_type === "public_transport";
    const usesEV = inputData.engine_type === "electric" || inputData.bus_type === "electric";
    const usesRenewable = inputData.electricity_source === "renewable";
    const isVegetarian = inputData.lunch_curry_type && !inputData.lunch_curry_type.includes("non_veg")
                      && inputData.dinner_curry_type && !inputData.dinner_curry_type.includes("non_veg");

    // Find top improvement area = activity with most open high-priority recs
    const topAreaRes = await db.query(
        `SELECT activity, COUNT(*) AS cnt
         FROM personalised_rec_queue q
         JOIN recommendations_log rl ON rl.id = q.rec_log_id
         WHERE q.user_id = $1
           AND q.status = 'active'
           AND q.priority = 'high'
         GROUP BY activity
         ORDER BY cnt DESC
         LIMIT 1`,
        [userId]
    );
    const topArea = topAreaRes.rows[0]?.activity || null;

    const engagementTier = totalSubs >= 20 ? "power"
                         : totalSubs >=  5 ? "engaged"
                         : "new";

    // UPSERT profile
    await db.query(
        `INSERT INTO user_recommendation_profile (
            user_id,
            travel_submissions_count,
            electricity_submissions_count,
            food_submissions_count,
            water_submissions_count,
            electronics_submissions_count,
            fashion_submissions_count,
            total_shown,
            engagement_tier,
            uses_public_transport,
            uses_ev,
            uses_renewable_energy,
            is_vegetarian,
            high_electricity_user,
            high_water_user,
            top_improvement_area,
            ${cfAvgField},
            profile_updated_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,
             (SELECT COUNT(*) FROM recommendations_log WHERE user_id=$1),
             $8,$9,$10,$11,$12,$13,$14,$15,$16, NOW()
         )
         ON CONFLICT (user_id) DO UPDATE SET
            travel_submissions_count      = $2,
            electricity_submissions_count = $3,
            food_submissions_count        = $4,
            water_submissions_count       = $5,
            electronics_submissions_count = $6,
            fashion_submissions_count     = $7,
            total_shown = (SELECT COUNT(*) FROM recommendations_log WHERE user_id=$1),
            engagement_tier               = $8,
            uses_public_transport = CASE WHEN $9 THEN TRUE ELSE user_recommendation_profile.uses_public_transport END,
            uses_ev               = CASE WHEN $10 THEN TRUE ELSE user_recommendation_profile.uses_ev END,
            uses_renewable_energy = CASE WHEN $11 THEN TRUE ELSE user_recommendation_profile.uses_renewable_energy END,
            is_vegetarian         = CASE WHEN $12 THEN TRUE ELSE user_recommendation_profile.is_vegetarian END,
            high_electricity_user = CASE WHEN $13 THEN TRUE ELSE user_recommendation_profile.high_electricity_user END,
            high_water_user       = CASE WHEN $14 THEN TRUE ELSE user_recommendation_profile.high_water_user END,
            top_improvement_area  = $15,
            ${cfAvgField}         = $16,
            profile_updated_at    = NOW()`,
        [
            userId,
            parseInt(c.travel       || 0),
            parseInt(c.electricity  || 0),
            parseInt(c.food         || 0),
            parseInt(c.water        || 0),
            parseInt(c.electronics  || 0),
            parseInt(c.fashion      || 0),
            engagementTier,
            usesPublicTransport,
            usesEV,
            usesRenewable,
            isVegetarian,
            (activity === "electricity" && cfValue > 220),   // high elec user flag
            (activity === "water" && inputData.total > 200), // high water user flag
            topArea,
            newAvgCF
        ]
    );
}


// ----------------------------------------------------------------
// 5. getPersonalisationContext()
// Call this BEFORE running the engine to enrich recommendations
// with user-history-aware context. Returns an object you can
// merge into the inputData before calling the engine.
// ----------------------------------------------------------------
export async function getPersonalisationContext(db, userId, activity) {
    const profileRes = await db.query(
        `SELECT * FROM user_recommendation_profile WHERE user_id = $1`,
        [userId]
    );
    const profile = profileRes.rows[0];
    if (!profile) return { isFirstTime: true, engagementTier: "new", previousRecs: [] };

    // What recs has this user already actioned for this activity?
    const actionedRes = await db.query(
        `SELECT recommendation_key, times_shown
         FROM recommendations_log
         WHERE user_id   = $1
           AND activity  = $2
           AND was_actioned = TRUE`,
        [userId, activity]
    );
    const actionedKeys = new Set(actionedRes.rows.map(r => r.recommendation_key));

    // What recs are currently open (not actioned/dismissed)?
    const openRes = await db.query(
        `SELECT recommendation_key, priority, times_shown
         FROM recommendations_log rl
         JOIN personalised_rec_queue q ON q.rec_log_id = rl.id
         WHERE rl.user_id  = $1
           AND rl.activity = $2
           AND q.status    = 'active'
         ORDER BY q.score DESC`,
        [userId, activity]
    );
    const openRecs = openRes.rows;

    // CF trend: is it getting better or worse?
    const avgField = `avg_cf_${activity}_30d`;
    const rollingAvg = parseFloat(profile[avgField] || 0);

    return {
        isFirstTime:          false,
        engagementTier:       profile.engagement_tier,
        actionedKeys,                  // Set of already-done rec keys
        openRecs,                      // Currently open recs
        rollingAvgCF:         rollingAvg,
        usesPublicTransport:  profile.uses_public_transport,
        usesEV:               profile.uses_ev,
        usesRenewable:        profile.uses_renewable_energy,
        isVegetarian:         profile.is_vegetarian,
        topImprovementArea:   profile.top_improvement_area,
        totalActioned:        profile.total_actioned,
        totalDismissed:       profile.total_dismissed
    };
}


// ----------------------------------------------------------------
// 6. getRecommendationStats()
// Summary stats for a user's recommendation history.
// Useful for the profile/dashboard page.
// ----------------------------------------------------------------
export async function getRecommendationStats(db, userId) {
    const res = await db.query(
        `SELECT
            COUNT(*)                                                   AS total_shown,
            COUNT(*) FILTER (WHERE was_actioned  = TRUE)              AS total_actioned,
            COUNT(*) FILTER (WHERE was_dismissed = TRUE)              AS total_dismissed,
            COUNT(*) FILTER (WHERE was_actioned = FALSE
                                AND was_dismissed = FALSE)            AS total_open,
            COUNT(*) FILTER (WHERE priority = 'high'
                                AND was_actioned = FALSE
                                AND was_dismissed = FALSE)            AS open_high,
            COUNT(*) FILTER (WHERE priority = 'medium'
                                AND was_actioned = FALSE
                                AND was_dismissed = FALSE)            AS open_medium,
            COUNT(*) FILTER (WHERE priority = 'low'
                                AND was_actioned = FALSE
                                AND was_dismissed = FALSE)            AS open_low
         FROM recommendations_log
         WHERE user_id = $1`,
        [userId]
    );

    const byActivity = await db.query(
        `SELECT activity,
                COUNT(*)                                              AS shown,
                COUNT(*) FILTER (WHERE was_actioned = TRUE)          AS actioned,
                COUNT(*) FILTER (WHERE was_actioned = FALSE
                               AND was_dismissed = FALSE)            AS open
         FROM recommendations_log
         WHERE user_id = $1
         GROUP BY activity
         ORDER BY open DESC`,
        [userId]
    );

    return {
        summary:    res.rows[0],
        byActivity: byActivity.rows
    };
}
