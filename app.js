import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import argon2 from "argon2";
import nodemailer from "nodemailer";
import session from "express-session";
import { randomInt } from "crypto"; // Built-in Node.js module, not deprecated

const app = express();
const port = 3000;

app.use(express.static("public"));
app.use(bodyParser.urlencoded({extended: true}));

// Configure session middleware
app.use(session({
    secret: 'dl7SK9pR9vN8oQ2zX5cB1aE4gF6jY0tL',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 } // 7 days instead of 10 minutes
  }));

// Add this middleware after your session configuration
app.use((req, res, next) => {
    // Make session data available to all templates automatically
    res.locals.hidden = req.session.hidden || "";
    res.locals.emailFirstLetter = req.session.emailFirstLetter || "";
    res.locals.isLoggedIn = req.session.isLoggedIn || false;
    res.locals.profileIcon =  req.session.profileIcon || "hidden";
    next();
});

// Add this middleware to pass flash messages between routes
app.use((req, res, next) => {
    res.locals.message = req.session.message;
    delete req.session.message;
    next();
});

// Middleware to check if user is logged in
function requireLogin(req, res, next) {
    if (req.session.isLoggedIn) {
      // User is logged in, proceed to the next middleware/route handler
      next();
    } else {
      // User is not logged in, set a message and redirect to login page
      req.session.message = {
        type: 'error',
        content: 'Please Signin to access this feature'
      };
      res.redirect("/signin");
    }
}

// Daily submission limit middleware
const checkDailySubmission = (tableName) => {
    return async (req, res, next) => {
      try {
        if (!req.session.isLoggedIn) {
          return res.redirect("/signin");
        }
        
        const userId = req.session.userId;
        const today = new Date().toISOString().split('T')[0];
        
        const checkResult = await db.query(
          `SELECT * FROM ${tableName} WHERE user_id = $1 AND submission_date = $2`,
          [userId, today]
        );
        
        if (checkResult.rows.length > 0) {
          // User has already submitted today
          return res.render(`${tableName.replace('_submissions', '')}.ejs`, {
            error: "You have already submitted your data today. Come back tomorrow!",
            limitReached: true,
            // Include any default values your template needs
          });
        }
        
        // Store the table name for use in the route handler
        req.submissionTable = tableName;
        next();
      } catch (error) {
        console.error(`Error checking daily submission for ${tableName}:`, error);
        return res.render(`${tableName.replace('_submissions', '')}.ejs`, {
          error: "An error occurred while processing your request",
        });
      }
    };
};

const db = new pg.Client({
    user: "postgres",
    database: "ecoquest",
    host: "localhost",
    password: "skcv4545",
    port: 5432   
});

db.connect();

// Email transporter setup
const transporter = nodemailer.createTransport({
  service: 'gmail', // or any other service
  auth: {
    user: 'ecoquest69@gmail.com', // replace with your email
    pass: 'umafvxobivtwssio'     // replace with your app password
  }
});

app.get("/", (req, res) => {
    res.render("home.ejs", {
        hidden: req.session.hidden || "",
        emailFirstLetter: req.session.emailFirstLetter || "",
        isLoggedIn: req.session.isLoggedIn || false,
    });
});

app.get("/signin", (req, res) => {
    res.render("signin.ejs");
});

app.get("/signup", (req, res) => {
    res.render("signup.ejs");
});

app.post("/signin", async(req, res) => {
    try {
        console.log(req.body);

        const email = req.body["email"]; // Corrected from req.body("email")
        const signin_password = req.body["signin_password"]; // Corrected from req.body("signin_password")

        // Spam bot detection
        if (req.body["email_2"]) {
            console.log(req.body["email_2"]);
            console.log("Spam bot detected!");
            return res.status(400).send("Spam detected. Submission rejected.");
        }

        // Check if user exists
        const userResult = await db.query("SELECT * FROM users WHERE email = $1", [email]);

        // If user doesn't exist
        if (userResult.rows.length === 0) {
            return res.render("signin.ejs", {
                error: "Email not found. Please sign up first."
            });
        }

        // If user exists, verify password
        const user = userResult.rows[0];
        const passwordMatch = await argon2.verify(user.password, signin_password);

        if (!passwordMatch) {
            return res.render("signin.ejs", {
                error: "Incorrect password. Please check your email and password."
            });
        }

        // Store values in session
        req.session.hidden = "hidden";
        req.session.emailFirstLetter = email[0];
        req.session.isLoggedIn = true;
        req.session.profileIcon = " ";
        req.session.userId = user.id; // Assuming you have a user ID

        // If password matches, redirect to home
        return res.redirect("/");

    } catch(err) {
        console.error("Signin error:", err);
        return res.status(500).render("signin.ejs", {
            error: "Server error. Please try again later."
        });
    }
});

app.post("/signup", async(req, res) => {
    try {
        console.log(req.body);

        const first_name = req.body['first_name'];
        const last_name = req.body['last_name'];
        const email = req.body['email'];
        const signup_password_1 = req.body['signup_password_1'];

        // Spam bot detection
        if (req.body["email_2"]) {
            console.log(req.body["email_2"]);
            console.log("Spam bot detected!");
            return res.status(400).send("Spam detected. Submission rejected.");
        }
        
        // Check if email already exists
        const emailCheckResult = await db.query("SELECT * FROM users WHERE email = $1", [email]);
        
        // If email exists
        if (emailCheckResult.rows.length > 0) {
            return res.render("signup.ejs", {
                error: "This email address is already registered. Please use a different email or sign in to your existing account."
            });
        }
        
        // Generate a 6-digit OTP using Node's built-in randomInt
        const otp = randomInt(100000, 999999).toString();
        
        // Store user data and OTP in session
        req.session.pendingUser = {
            first_name,
            last_name,
            email,
            password: signup_password_1, // Will be hashed during final registration
            otp,
            otpExpiry: Date.now() + 600000 // OTP valid for 10 minutes
        };
        
        // Send OTP to user's email
        const mailOptions = {
            from: 'ecoquest69@gmail.com',
            to: email,
            subject: 'Email Verification OTP',
            html: `
                <h2>Email Verification</h2>
                <p>Hi ${first_name},</p>
                <p>Thank you for signing up! Please use the following OTP to verify your email address:</p>
                <h3 style="font-size: 24px; background-color: #f2f2f2; padding: 10px; display: inline-block;">${otp}</h3>
                <p>This OTP will expire in 10 minutes.</p>
                <p>If you didn't request this verification, please ignore this email.</p>
            `
        };
        
        await transporter.sendMail(mailOptions);
        
        // Render the verification page
        res.render("verify-otp.ejs", { email });
        
    } catch (err) {
        console.error("Error during signup:", err);
        return res.status(500).send("Registration failed. Please try again later.");
    }
});

// Step 2: User submits OTP for verification
app.post("/verify-otp", async (req, res) => {
    try {
        const { otp } = req.body;
        const pendingUser = req.session.pendingUser;
        
        // Check if there's a pending verification
        if (!pendingUser) {
            return res.status(400).send("No verification in progress. Please sign up again.");
        }
        
        // Check if OTP has expired
        if (Date.now() > pendingUser.otpExpiry) {
            delete req.session.pendingUser;
            return res.status(400).render("verify-otp.ejs", {
                error: "OTP has expired. Please sign up again."
            });
        }
        
        // Verify OTP
        if (otp !== pendingUser.otp) {
            return res.status(400).render("verify-otp.ejs", { 
                email: pendingUser.email,
                error: "Invalid OTP. Please try again."
            });
        }
        
        // OTP verified, hash password and create user in database
        const hashedPassword = await argon2.hash(pendingUser.password);
        
        await db.query(
            "INSERT INTO users(first_name, last_name, email, password, email_verified) VALUES($1, $2, $3, $4, $5)",
            [pendingUser.first_name, pendingUser.last_name, pendingUser.email, hashedPassword, true]
        );
        
        // Clear the pending user from session
        delete req.session.pendingUser;
        
        // Redirect to signin page with success message
        res.render("signin.ejs", {
            success: "Email verified and account created successfully! Please sign in."
        });
        
    } catch (error) {
        console.error("Error during OTP verification:", error);
        res.status(500).send("An error occurred during verification. Please try again later.");
    }
});

// Route to resend OTP if needed
app.post("/resend-otp", async (req, res) => {
    try {
        const pendingUser = req.session.pendingUser;
        
        if (!pendingUser) {
            return res.status(400).send("No verification in progress. Please sign up again.");
        }
        
        // Generate a new OTP
        const newOtp = randomInt(100000, 999999).toString();
        
        // Update the session
        pendingUser.otp = newOtp;
        pendingUser.otpExpiry = Date.now() + 600000; // Reset 10-minute timer
        req.session.pendingUser = pendingUser;
        
        // Send the new OTP
        const mailOptions = {
            from: 'ecoquest69@gmail.com',
            to: pendingUser.email,
            subject: 'New Email Verification OTP',
            html: `
                <h2>Email Verification</h2>
                <p>Hi ${pendingUser.first_name},</p>
                <p>Here is your new OTP to verify your email address:</p>
                <h3 style="font-size: 24px; background-color: #f2f2f2; padding: 10px; display: inline-block;">${newOtp}</h3>
                <p>This OTP will expire in 10 minutes.</p>
                <p>If you didn't request this verification, please ignore this email.</p>
            `
        };
        
        await transporter.sendMail(mailOptions);
        
        res.render("verify-otp.ejs", { 
            email: pendingUser.email,
            message: "A new OTP has been sent to your email."
        });
        
    } catch (error) {
        console.error("Error resending OTP:", error);
        res.status(500).send("An error occurred while resending OTP. Please try again later.");
    }
});

app.get("/profile", (req, res) => {
    res.render("profile.ejs");
});

app.get("/activity", (req, res) => {
    res.render("activity.ejs");
});

// Apply the middleware to all protected routes
app.get("/travel", requireLogin, (req, res) => {
    res.render("travel.ejs", {
      totalCo2: null,
      totalTrees: null,
      unit: null,
      personalTransport: null
    });
});


// Route to handle the form submission
app.post("/travel", checkDailySubmission('travel_submissions'), async(req, res) => {
    try {
        // Emission factors (kg CO₂ per unit)
        const emissionFactors = {
            petrol: 2.31,    // kg CO₂ per liter
            diesel: 2.68,    // kg CO₂ per liter
            CNG: 2.74,       // kg CO₂ per kg
            coal: 0.8,       // kg CO₂ per kWh
            naturalGas: 0.4, // kg CO₂ per kWh
            renewable: 0,    // No emissions
            mix: 0.5
        }

        // Passenger estimates for buses
        const passenger_estimates = {
            "full_standing": 65,
            "full": 54,
            "medium": 35,
            "few": 20
        }

        // Extract all user inputs from req.body
        const {
            transport_type,
            vehicle_type,
            engine_type,
            mileage,
            battery_capacity,
            vehicle_range,
            electricity_source,
            personal_distance_travelled,
            public_distance_travelled,
            no_of_passengers,
            public_vehicle_type,
            bus_type,
            passenger_estimate
        } = req.body;
        
        console.log(req.body);
        let carbonFootprint = 0;
        
        // **Personal Transport Calculation**
        if (transport_type === "personal_transport") {
            if (["petrol", "diesel", "CNG"].includes(engine_type)) {
                carbonFootprint = ((personal_distance_travelled / mileage) * emissionFactors[engine_type]) / no_of_passengers;
            } else if (engine_type === "electric") {
                let electricityMileage = vehicle_range / battery_capacity;
                carbonFootprint = ((personal_distance_travelled / electricityMileage) * emissionFactors[electricity_source]) / no_of_passengers;
            }
        }
        
        // **Public Transport Calculation**
        if (transport_type === "public_transport") {
            if (public_vehicle_type === "3-wheeler") {
                carbonFootprint = ((public_distance_travelled / 25) * 2.58) / 3; 
            } else if (public_vehicle_type === "bus") {
                if (bus_type === "diesel") {
                    carbonFootprint = ((public_distance_travelled / 3) * 2.68) / passenger_estimates[passenger_estimate];
                } else if (bus_type === "electric") {
                    carbonFootprint = ((public_distance_travelled / 0.63) * 0.6) / passenger_estimates[passenger_estimate];
                }
            }
        }

        let carbonFootprintPerYear = carbonFootprint * 365;
        let noOfTress = carbonFootprintPerYear / 22;

        let personalTransport = false;
        if(transport_type === "personal_transport"){
            personalTransport = true;
        }

        // Current date
        const currentDate = new Date().toISOString().split('T')[0];

        // Store all user inputs and carbon footprint in the database
        await db.query(
            `INSERT INTO travel_data (
                user_id, 
                submission_date, 
                transport_type, 
                vehicle_type, 
                engine_type, 
                mileage, 
                battery_capacity, 
                vehicle_range, 
                electricity_source, 
                personal_distance_travelled,
                public_distance_travelled,
                no_of_passengers, 
                public_vehicle_type, 
                bus_type, 
                passenger_estimate, 
                total_cf
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
                req.session.userId, 
                currentDate,
                transport_type,
                vehicle_type? vehicle_type: null,
                engine_type? engine_type: null,
                mileage? mileage: null,
                battery_capacity? battery_capacity: null,
                vehicle_range? vehicle_range: null,
                electricity_source? electricity_source: null,
                personal_distance_travelled? personal_distance_travelled: null,
                public_distance_travelled? public_distance_travelled: null,
                no_of_passengers? no_of_passengers: null,
                public_vehicle_type? public_vehicle_type: null,
                bus_type? bus_type: null,
                passenger_estimate? passenger_estimate: null,
                carbonFootprint
            ]
        );

        // After successful calculation, record the submission
        await db.query(
            "INSERT INTO travel_submissions (user_id, submission_date) VALUES ($1, $2)",
            [req.session.userId, currentDate]
        );
    
        if (carbonFootprint < 1) {
            // Convert to grams and render
            res.render("travel.ejs", {
                totalCo2: Math.ceil((carbonFootprintPerYear)), // in grams
                totalTrees: Math.ceil(noOfTress), // Round up to nearest whole tree
                unit: "grams", // Add unit to clarify on frontend
                personalTransport: personalTransport,
                electricity_source: electricity_source,
                carbonFootprintToday: Math.ceil(carbonFootprint * 1000),
                vehicle_type: vehicle_type,
                fuel_type: engine_type,
                distance_traveled: transport_type === "personal_transport" ? personal_distance_travelled : public_distance_travelled,
                electricity_source
            });
        } else {
            // Keep in kilograms and render
            res.render("travel.ejs", {
                totalCo2: Math.ceil(carbonFootprintPerYear), // in kilograms
                totalTrees: Math.ceil(noOfTress), // Round up to nearest whole tree
                unit: "kg's", // Add unit to clarify on frontend
                personalTransport: personalTransport,
                electricity_source: electricity_source,
                carbonFootprintToday: Math.ceil(carbonFootprint),
                vehicle_type: vehicle_type,
                fuel_type: engine_type,
                distance_traveled: transport_type === "personal_transport" ? personal_distance_travelled : public_distance_travelled,
                electricity_source
            });
        }
    } catch (error) {
        console.error("Error in travel submission:", error);
        return res.render("travel.ejs", {
            error: "An error occurred while processing your submission",
        });
    }
});

// Route to display the enhanced travel dashboard
app.get("/travel-dashboard", async (req, res) => {
    try {
        // Check if user is logged in
        if (!req.session.userId) {
            return res.redirect("/login");
        }

        // Fetch travel data for the current user with all relevant fields
        const result = await db.query(
            `SELECT 
                submission_date, 
                total_cf, 
                transport_type, 
                vehicle_type, 
                engine_type, 
                electricity_source,
                personal_distance_travelled,
                public_distance_travelled
             FROM travel_data 
             WHERE user_id = $1 
             ORDER BY submission_date ASC`,
            [req.session.userId]
        );

        const travelData = result.rows;
        
        // Calculate statistics
        let totalEmissions = 0;
        let totalDistance = 0;
        let transportTypeCounts = { personal_transport: 0, public_transport: 0 };
        let emissionsByTransportType = { personal_transport: 0, public_transport: 0 };
        let emissionsByFuelType = {};
        
        travelData.forEach(entry => {
            const emission = parseFloat(entry.total_cf);
            totalEmissions += emission;
            
            // Count by transport type
            transportTypeCounts[entry.transport_type]++;
            emissionsByTransportType[entry.transport_type] += emission;
            
            // Count by fuel type
            const fuelType = entry.engine_type || entry.bus_type || 'unknown';
            if (!emissionsByFuelType[fuelType]) {
                emissionsByFuelType[fuelType] = 0;
            }
            emissionsByFuelType[fuelType] += emission;
            
            // Calculate total distance
            if (entry.personal_distance_travelled) {
                totalDistance += parseFloat(entry.personal_distance_travelled);
            } else if (entry.public_distance_travelled) {
                totalDistance += parseFloat(entry.public_distance_travelled);
            }
        });
        
        // Calculate averages
        const averageEmissions = travelData.length > 0 ? totalEmissions / travelData.length : 0;
        const averageDistance = travelData.length > 0 ? totalDistance / travelData.length : 0;

        res.render("travel-dashboard.ejs", {
            travelData: JSON.stringify(travelData),
            totalEmissions: Math.ceil(totalEmissions),
            averageEmissions: Math.ceil(averageEmissions),
            totalDistance: Math.ceil(totalDistance),
            averageDistance: Math.ceil(averageDistance),
            transportTypeCounts: JSON.stringify(transportTypeCounts),
            emissionsByTransportType: JSON.stringify(emissionsByTransportType),
            emissionsByFuelType: JSON.stringify(emissionsByFuelType),
            entriesCount: travelData.length
        });
    } catch (error) {
        console.error("Error fetching travel dashboard data:", error);
        res.render("travel-dashboard.ejs", {
            error: "An error occurred while fetching your travel data"
        });
    }
});

app.get("/electricity", requireLogin, (req, res) => {
    res.render("electricity.ejs");
});

app.post("/electricity", checkDailySubmission('electricity_submissions'), async(req, res) => {

    try {
        const emissionFactors = {
            coal: 0.8,       // kg CO₂ per kWh
            naturalGas: 0.4, // kg CO₂ per kWh
            renewable: 0,    // No emissions
            mix: 0.5
        }
    
        let electricity_used = req.body["electricity_used"];
        let electricity_source = req.body["electricity_source"];
    
        let carbonFootprint = electricity_used * emissionFactors[electricity_source];
        let carbonFootprintPerYear = carbonFootprint * 12;
        let noOfTress = carbonFootprintPerYear / 22;
    
        // Current date
        const currentDate = new Date().toISOString().split('T')[0];
        
        // Store user inputs and carbon footprint in the database
        await db.query(
            `INSERT INTO electricity_data (
                user_id, 
                submission_date, 
                electricity_used, 
                electricity_source, 
                total_cf
            ) VALUES ($1, $2, $3, $4, $5)`,
            [
                req.session.userId, 
                currentDate,
                electricity_used,
                electricity_source,
                carbonFootprint
            ]
        );
    
        // After successful calculation, record the submission
        await db.query(
            "INSERT INTO electricity_submissions (user_id, submission_date) VALUES ($1, $2)",
            [req.session.userId, currentDate]
        );
    
        res.render("electricity.ejs", {
            carbonFootprint: Math.ceil(carbonFootprint),
            carbonFootprintPerYear: Math.ceil(carbonFootprintPerYear),
            electricity_used: electricity_used,
            electricity_source: electricity_source,
            noOfTress: Math.ceil(noOfTress)
        });
    } catch (error) {
        console.error("Error in electricity submission:", error);
        res.render("electricity.ejs", {
            error: "An error occurred while processing your submission"
        });
    }
});

app.get("/food", requireLogin ,(req, res) =>{
    res.render("food.ejs");
});

app.post("/food", checkDailySubmission('food_submissions'), async(req, res) => {

    try{

        const tiffenCF = { // kg CO₂e
            chapati: 0.141,
            dosa: 0.183,
            idli: 0.124,
            parotta: 0.186,
            vada: 0.129
        }
        const tiffenCal = { // kcal
            chapati: 210,
            dosa: 225,
            idli: 102.5,
            parotta: 300,
            vada: 225
        }
    
        const upmaCF = {
            little: 0.139,
            medium: 0.258,
            large: 0.378
        }
        const upmaCal = {
            little: 276,
            medium: 519,
            large: 762
        }
    
        const riceCF = {
            little: 0.675,
            medium: 1.35,
            large: 2.025
        }
        const riceCal = {
            little: 325,
            medium: 650,
            large: 975
        }
    
        const singleChapatiCF = 0.04; 
        const singleChapatiCal = 90; 
    
        const vegCurriesCF = { // kg CO₂e per 100g
            amaranth_leaves_curry: 0.06,
            ash_gourd_curry: 0.04,
            beetroot_curry: 0.05,
            bitter_gourd_curry: 0.05,
            bottle_gourd_curry: 0.04,
            broccoli_curry: 0.06,
            brinjal_curry: 0.05,
            cabbage_curry: 0.04,
            capsicum_curry: 0.05,
            carrot_curry: 0.05,
            cauliflower_curry: 0.05,
            cashew_nut_curry: 0.25,
            chow_chow_curry: 0.04,
            dal: 0.10,
            drumstick_curry: 0.05,
            fenugreek_leaves_curry: 0.06,
            field_beans_curry: 0.08,
            french_beans_curry: 0.07,
            garlic_pickle: 0.10,
            green_peas_curry: 0.09,
            ivy_gourd_fry: 0.06,
            green_sorrel_leaves_curry: 0.06,
            ladys_finger_curry: 0.05,
            mixed_vegetable_curry: 0.06,
            mushroom_curry: 0.08,
            onion_curry: 0.05,
            palak_paneer: 0.30,
            paneer_butter_masala: 0.40,
            potato_curry: 0.05,
            pumpkin_curry: 0.04,
            radish_curry: 0.04,
            red_sorrel_leaves_curry: 0.06,
            sambar: 0.10,
            snake_gourd_curry: 0.04,
            spinach_curry: 0.06,
            tomato_curry: 0.05
        }
        
        const vegCurriesCal = { // kcal per 100g
            amaranth_leaves_curry: 60,
            ash_gourd_curry: 40,
            beetroot_curry: 70,
            bitter_gourd_curry: 50,
            bottle_gourd_curry: 40,
            broccoli_curry: 60,
            brinjal_curry: 60,
            cabbage_curry: 50,
            capsicum_curry: 60,
            carrot_curry: 70,
            cauliflower_curry: 60,
            cashew_nut_curry: 200,
            chow_chow_curry: 50,
            dal: 120,
            drumstick_curry: 60,
            fenugreek_leaves_curry: 60,
            field_beans_curry: 100,
            french_beans_curry: 80,
            garlic_pickle: 150,
            green_peas_curry: 100,
            ivy_gourd_fry: 80,
            green_sorrel_leaves_curry: 60,
            ladys_finger_curry: 60,
            mixed_vegetable_curry: 70,
            mushroom_curry: 70,
            onion_curry: 60,
            palak_paneer: 150,
            paneer_butter_masala: 200,
            potato_curry: 100,
            pumpkin_curry: 50,
            radish_curry: 50,
            red_sorrel_leaves_curry: 60,
            sambar: 100,
            snake_gourd_curry: 40,
            spinach_curry: 60,
            tomato_curry: 60
        }
    
        const nonVegCurriesCF = { // kg CO₂e per 100g
            chicken_curry: 0.70,
            butter_chicken_masala: 0.85,
            chicken_fry: 0.75,
            crab: 0.50,
            egg_curry: 0.25,
            fish_curry: 0.40,
            fish_fry: 0.45,
            japanese_quail: 0.80,
            lamb_curry: 2.00,
            lobster: 0.60,
            mutton_curry: 2.00,
            mutton_fry: 2.10,
            prawns_fry: 0.55,
            rabbit: 0.90
        }
        
        const nonVegCurriesCal = { // kcal per 100g
            chicken_curry: 130,
            butter_chicken_masala: 200,
            chicken_fry: 180,
            crab: 90,
            egg_curry: 120,
            fish_curry: 110,
            fish_fry: 150,
            japanese_quail: 160,
            lamb_curry: 150,
            lobster: 100,
            mutton_curry: 160,
            mutton_fry: 200,
            prawns_fry: 140,
            rabbit: 150
        }
    
        const othersSnackCF = { // kg CO₂e per 1 quantity
            biscuits: 0.0225,
            bread: 0.03,
            chocolates: 0.035,
            eggs_boiled: 0.125
        }
        
        const othersSnackCal = { // kcal per 1 quantity
            biscuits: 67.5,
            bread: 75,
            chocolates: 55,
            eggs_boiled: 75
        }
    
        const cerealsCF = { // kg CO₂e
            small_bowl: 0.495,
            medium_bowl: 0.5175,
            large_bowl: 0.54
        };
        
        const cerealsCal = { // kcal
            small_bowl: 204,
            medium_bowl: 261,
            large_bowl: 318
        };
    
        const fruitsCF = { // kg CO₂e per 150g
            apple: 0.09,
            apricot: 0.12,
            avocado: 0.29,
            banana: 0.11,
            black_grapes: 0.14,
            blueberries: 0.20,
            cherries: 0.15,
            custard_apple: 0.12,
            dates: 0.23,
            durian: 0.30,
            grapes: 0.14,
            guava: 0.11,
            indian_fig: 0.23,
            jackfruit: 0.15,
            kiwi: 0.20,
            mango: 0.29,
            muskmelon: 0.09,
            orange: 0.23,
            papaya: 0.23,
            peach: 0.12,
            pineapple: 0.17,
            pomegranate: 0.18,
            red_date: 0.23,
            sapota: 0.12,
            strawberries: 0.29,
            watermelon: 0.03
        };
    
        const fruitsCal = { // kcal per 150g
            apple: 78,
            apricot: 72,
            avocado: 240,
            banana: 134,
            black_grapes: 104,
            blueberries: 86,
            cherries: 95,
            custard_apple: 152,
            dates: 416,
            durian: 221,
            grapes: 104,
            guava: 102,
            indian_fig: 111,
            jackfruit: 143,
            kiwi: 92,
            mango: 90,
            muskmelon: 51,
            orange: 71,
            papaya: 65,
            peach: 59,
            pineapple: 75,
            pomegranate: 125,
            red_date: 119,
            sapota: 125,
            strawberries: 50,
            watermelon: 45
        };
    
        const milkCF = { // kg CO₂e
            tea_glass: 0.3,
            drinking_glass: 0.75,
            a_bowl: 0.6
        };
        
        const milkCal = { // kcal
            tea_glass: 60,
            drinking_glass: 150,
            a_bowl: 120
        };
    
        const meal_type = req.body["meal_type"];
    
        /* Breakfast Section */
        const breakfast_type = req.body["breakfast_type"];
        const breakfast_chapati_count = req.body["breakfast_chapati_count"];
        const breakfast_dosa_count = req.body["breakfast_dosa_count"];
        const breakfast_idli_count = req.body["breakfast_idli_count"];
        const breakfast_parotta_count = req.body["breakfast_parotta_count"];
        const breakfast_upma_quantity = req.body["breakfast_upma_quantity"];
        const breakfast_vada_count = req.body["breakfast_vada_count"];
    
        /* Lunch Section */
        const lunch_type = req.body["lunch_type"];
        const lunch_rice_quantity = req.body["lunch_rice_quantity"];
        const lunch_chapati_count = req.body["lunch_chapati_count"];
        const lunch_curry_type = req.body["lunch_curry_type"];
        const lunch_veg_curry = req.body["lunch_veg_curry"];
        const lunch_non_veg_curry = req.body["lunch_non_veg_curry"];
        const lunch_curry_quantity = req.body["lunch_curry_quantity"];
    
        /* Dinner Section */
        const dinner_type = req.body["dinner_type"];
        const dinner_rice_quantity = req.body["dinner_rice_quantity"];
        const dinner_chapati_count = req.body["dinner_chapati_count"];
        const dinner_curry_type = req.body["dinner_curry_type"];
        const dinner_veg_curry = req.body["dinner_veg_curry"];
        const dinner_non_veg_curry = req.body["dinner_non_veg_curry"];
        const dinner_curry_quantity = req.body["dinner_curry_quantity"];
        const dinner_dosa_count = req.body["dinner_dosa_count"];
        const dinner_idli_count = req.body["dinner_idli_count"];
        const dinner_parotta_count = req.body["dinner_parotta_count"];
        const dinner_upma_quantity = req.body["dinner_upma_quantity"];
        const dinner_vada_count = req.body["dinner_vada_count"];
    
        /* Others Section */
        const others_type = req.body["others_type"];
        const biscuits_count = req.body["biscuits_count"];
        const bread_count = req.body["bread_count"];
        const cereals_quantity = req.body["cereals_quantity"];
        const chocolates_count = req.body["chocolates_count"];
        const eggs_count = req.body["eggs_count"];
        const fruits_type = req.body["fruits_type"];
        const fruits_quantity = req.body["fruits_quantity"];
        const milk_quantity = req.body["milk_quantity"];
    
        let breakfastTotalCal = 0;
        let lunchTotalCal = 0;
        let dinnerTotalCal = 0;
        let othersTotalCal = 0;
    
        let breakfastTotalCF = 0;
        let lunchTotalCF = 0;
        let dinnerTotalCF = 0;
        let othersTotalCF = 0;
        
        let totalCal = 0;
        let totalCF = 0;
    
    
        /* Breakfast CF and Cal Calculation */
        if(breakfast_chapati_count){
            breakfastTotalCF += tiffenCF["chapati"] * breakfast_chapati_count;
            breakfastTotalCal += tiffenCal["chapati"] * breakfast_chapati_count;
        }
        if(breakfast_dosa_count){
            breakfastTotalCF += tiffenCF["dosa"] * breakfast_dosa_count;
            breakfastTotalCal += tiffenCal["dosa"] * breakfast_dosa_count;
        }
        if(breakfast_idli_count){
            breakfastTotalCF += tiffenCF["idli"] * breakfast_idli_count;
            breakfastTotalCal += tiffenCal["idli"] * breakfast_idli_count;
        }
        if(breakfast_parotta_count){
            breakfastTotalCF += tiffenCF["parotta"] * breakfast_parotta_count;
            breakfastTotalCal += tiffenCal["parotta"] * breakfast_parotta_count;
        }
        if(breakfast_upma_quantity){
            breakfastTotalCF += upmaCF[breakfast_upma_quantity];
            breakfastTotalCal += upmaCal[breakfast_upma_quantity];
        }
        if(breakfast_vada_count){
            breakfastTotalCF += tiffenCF["vada"] * breakfast_chapati_count;
            breakfastTotalCal += tiffenCal["vada"] * breakfast_chapati_count;
        }
    
        /* Lunch CF and Cal Calculations */
        if(lunch_rice_quantity){
            lunchTotalCF += riceCF[lunch_rice_quantity];
            lunchTotalCal += riceCal[lunch_rice_quantity];
        }
        if(lunch_chapati_count){
            lunchTotalCF += singleChapatiCF;
            lunchTotalCal += singleChapatiCal;
        }
        if(lunch_veg_curry){
            lunchTotalCF += vegCurriesCF[lunch_veg_curry] * lunch_curry_quantity;
            lunchTotalCal += vegCurriesCal[lunch_veg_curry] * lunch_curry_quantity;
        }
        if(lunch_non_veg_curry){
            lunchTotalCF += nonVegCurriesCF[lunch_non_veg_curry] * lunch_curry_quantity;
            lunchTotalCal += nonVegCurriesCal[lunch_non_veg_curry] * lunch_curry_quantity;
        }
    
        /* Dinner CF and Cal Calculations */
        if(dinner_rice_quantity){
            dinnerTotalCF += riceCF[dinner_rice_quantity];
            dinnerTotalCal += riceCal[dinner_rice_quantity];
        }
        if(dinner_chapati_count){
            dinnerTotalCF += singleChapatiCF;
            dinnerTotalCal += singleChapatiCal;
        }
        if(dinner_veg_curry){
            dinnerTotalCF += vegCurriesCF[dinner_veg_curry] * dinner_curry_quantity;
            dinnerTotalCal += vegCurriesCal[dinner_veg_curry] * dinner_curry_quantity;
        }
        if(dinner_non_veg_curry){
            dinnerTotalCF += nonVegCurriesCF[dinner_non_veg_curry] * dinner_curry_quantity;
            dinnerTotalCal += nonVegCurriesCal[dinner_non_veg_curry] * dinner_curry_quantity;
        }
        if(dinner_dosa_count){
            dinnerTotalCF += tiffenCF["dosa"] * dinner_dosa_count;
            dinnerTotalCal += tiffenCal["dosa"] * dinner_dosa_count;
        }
        if(dinner_idli_count){
            dinnerTotalCF += tiffenCF["idli"] * dinner_idli_count;
            dinnerTotalCal += tiffenCal["idli"] * dinner_idli_count;
        }
        if(dinner_parotta_count){
            dinnerTotalCF += tiffenCF["parotta"] * dinner_parotta_count;
            dinnerTotalCal += tiffenCal["parotta"] * dinner_parotta_count;
        }
        if(dinner_upma_quantity){
            dinnerTotalCF += upmaCF[dinner_upma_quantity];
            dinnerTotalCal += upmaCal[dinner_upma_quantity];
        }
        if(dinner_vada_count){
            dinnerTotalCF += tiffenCF["vada"] * dinner_chapati_count;
            dinnerTotalCal += tiffenCal["vada"] * dinner_chapati_count;
        }
        
        /* Others CF and Cal Calculations */
        if(biscuits_count){
            othersTotalCF += othersSnackCF["biscuits"];
            othersTotalCal += othersSnackCal["biscuits"];
        }
        if(bread_count){
            othersTotalCF += othersSnackCF["bread"];
            othersTotalCal += othersSnackCal["bread"];
        }
        if(chocolates_count){
            othersTotalCF += othersSnackCF["chocolates"];
            othersTotalCal += othersSnackCal["chocolates"];
        }
        if(eggs_count){
            othersTotalCF += othersSnackCF["eggs_boiled"];
            othersTotalCal += othersSnackCal["eggs_boiled"];
        }
        if(cereals_quantity){
            othersTotalCF += cerealsCF[cereals_quantity];
            othersTotalCal += cerealsCal[cereals_quantity];
        }
        if(fruits_quantity == "small_bowl"){
            othersTotalCF += fruitsCF[fruits_type];
            othersTotalCal += fruitsCal[fruits_type];
        }
        if(fruits_quantity == "medium_bowl"){
            othersTotalCF += fruitsCF[fruits_type] * 2;
            othersTotalCal += fruitsCal[fruits_type] * 2;
        }
        if(fruits_quantity == "large_bowl"){
            othersTotalCF += fruitsCF[fruits_type] * 3;
            othersTotalCal += fruitsCal[fruits_type] * 3;
        }
        if(milk_quantity){
            othersTotalCF += milkCF[milk_quantity];
            othersTotalCal += milkCal[milk_quantity];
        }
    
        totalCF = breakfastTotalCF + lunchTotalCF + dinnerTotalCF + othersTotalCF;
        totalCal = breakfastTotalCal + lunchTotalCal + dinnerTotalCal + othersTotalCal;
    
       console.log(req.body);

      // Begin database transaction
      await db.query('BEGIN');

      const currentDate = new Date().toISOString().split('T')[0];
        
      // Insert breakfast data
    if (breakfast_type || breakfast_chapati_count || breakfast_dosa_count || 
        breakfast_idli_count || breakfast_parotta_count || breakfast_upma_quantity || 
        breakfast_vada_count) {
        
        await db.query(
            `INSERT INTO breakfast_inputs 
            (user_id, date, breakfast_type, chapati_count, dosa_count, 
            idli_count, parotta_count, upma_quantity, vada_count)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
                req.session.userId, 
                currentDate, 
                breakfast_type ? (typeof breakfast_type === 'object' ? JSON.stringify(breakfast_type).replace(/[{}"]/g, '') : breakfast_type) : null, 
                breakfast_chapati_count ? breakfast_chapati_count : null, 
                breakfast_dosa_count ? breakfast_dosa_count : null,
                breakfast_idli_count ? breakfast_idli_count : null, 
                breakfast_parotta_count ? breakfast_parotta_count : null, 
                breakfast_upma_quantity ? breakfast_upma_quantity : null, 
                breakfast_vada_count ? breakfast_vada_count : null
            ]
        );
    }

    // Insert lunch data
    if (lunch_type || lunch_rice_quantity || lunch_chapati_count || lunch_curry_type || 
        lunch_veg_curry || lunch_non_veg_curry || lunch_curry_quantity) {
        
        await db.query(
            `INSERT INTO lunch_inputs 
            (user_id, date, lunch_type, rice_quantity, chapati_count, 
            curry_type, veg_curry, non_veg_curry, curry_quantity)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
                req.session.userId, 
                currentDate, 
                lunch_type ? (typeof lunch_type === 'object' ? JSON.stringify(lunch_type).replace(/[{}"]/g, '') : lunch_type) : null, 
                lunch_rice_quantity ? lunch_rice_quantity : null, 
                lunch_chapati_count ? lunch_chapati_count : null,
                lunch_curry_type ? (typeof lunch_curry_type === 'object' ? JSON.stringify(lunch_curry_type).replace(/[{}"]/g, '') : lunch_curry_type) : null, 
                lunch_veg_curry ? (typeof lunch_veg_curry === 'object' ? JSON.stringify(lunch_veg_curry).replace(/[{}"]/g, '') : lunch_veg_curry) : null, 
                lunch_non_veg_curry ? (typeof lunch_non_veg_curry === 'object' ? JSON.stringify(lunch_non_veg_curry).replace(/[{}"]/g, '') : lunch_non_veg_curry) : null, 
                lunch_curry_quantity ? lunch_curry_quantity : null
            ]
        );
    }

    // Insert dinner data
    if (dinner_type || dinner_rice_quantity || dinner_chapati_count || dinner_curry_type || 
        dinner_veg_curry || dinner_non_veg_curry || dinner_curry_quantity || dinner_dosa_count ||
        dinner_idli_count || dinner_parotta_count || dinner_upma_quantity || dinner_vada_count) {
        
        await db.query(
            `INSERT INTO dinner_inputs 
            (user_id, date, dinner_type, rice_quantity, chapati_count, 
            curry_type, veg_curry, non_veg_curry, curry_quantity,
            dosa_count, idli_count, parotta_count, upma_quantity, vada_count)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
            [
                req.session.userId, 
                currentDate, 
                dinner_type ? (typeof dinner_type === 'object' ? JSON.stringify(dinner_type).replace(/[{}"]/g, '') : dinner_type) : null, 
                dinner_rice_quantity ? dinner_rice_quantity : null, 
                dinner_chapati_count ? dinner_chapati_count : null,
                dinner_curry_type ? (typeof dinner_curry_type === 'object' ? JSON.stringify(dinner_curry_type).replace(/[{}"]/g, '') : dinner_curry_type) : null, 
                dinner_veg_curry ? (typeof dinner_veg_curry === 'object' ? JSON.stringify(dinner_veg_curry).replace(/[{}"]/g, '') : dinner_veg_curry) : null, 
                dinner_non_veg_curry ? (typeof dinner_non_veg_curry === 'object' ? JSON.stringify(dinner_non_veg_curry).replace(/[{}"]/g, '') : dinner_non_veg_curry) : null, 
                dinner_curry_quantity ? dinner_curry_quantity : null,
                dinner_dosa_count ? dinner_dosa_count : null, 
                dinner_idli_count ? dinner_idli_count : null, 
                dinner_parotta_count ? dinner_parotta_count : null, 
                dinner_upma_quantity ? dinner_upma_quantity : null, 
                dinner_vada_count ? dinner_vada_count : null
            ]
        );
    }

    // Insert others/snacks data
    if (others_type || biscuits_count || bread_count || cereals_quantity || chocolates_count ||
        eggs_count || fruits_type || fruits_quantity || milk_quantity) {
        
        await db.query(
            `INSERT INTO others_inputs 
            (user_id, date, others_type, biscuits_count, bread_count, 
            cereals_quantity, chocolates_count, eggs_count, fruits_type,
            fruits_quantity, milk_quantity)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
                req.session.userId, 
                currentDate, 
                others_type ? (typeof others_type === 'object' ? JSON.stringify(others_type).replace(/[{}"]/g, '') : others_type) : null, 
                biscuits_count ? biscuits_count : null, 
                bread_count ? bread_count : null,
                cereals_quantity ? cereals_quantity : null, 
                chocolates_count ? chocolates_count : null, 
                eggs_count ? eggs_count : null, 
                fruits_type ? (typeof fruits_type === 'object' ? JSON.stringify(fruits_type).replace(/[{}"]/g, '') : fruits_type) : null,
                fruits_quantity ? fruits_quantity : null, 
                milk_quantity ? milk_quantity : null
            ]
        );
    }

    // Insert carbon footprint summary - keep total_cf and total_calories as is
    await db.query(
        `INSERT INTO food_data 
        (user_id, date, breakfast_cf, breakfast_calories, 
        lunch_cf, lunch_calories, dinner_cf, dinner_calories,
        others_cf, others_calories, total_cf, total_calories)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
            req.session.userId, 
            currentDate, 
            breakfastTotalCF ? breakfastTotalCF : null, 
            breakfastTotalCal ? breakfastTotalCal : null,
            lunchTotalCF ? lunchTotalCF : null, 
            lunchTotalCal ? lunchTotalCal : null,
            dinnerTotalCF ? dinnerTotalCF : null, 
            dinnerTotalCal ? dinnerTotalCal : null,
            othersTotalCF ? othersTotalCF : null, 
            othersTotalCal ? othersTotalCal : null,
            totalCF, 
            totalCal
        ]
    );

        await db.query(
            "INSERT INTO food_submissions (user_id, submission_date) VALUES ($1, $2)",
            [req.session.userId, new Date().toISOString().split('T')[0]]
        );
        
        // Commit transaction
        await db.query('COMMIT');    
    
        res.render('food.ejs', {
            breakfastTotalCF: breakfastTotalCF,
            breakfastTotalCal: breakfastTotalCal,
            lunchTotalCF: lunchTotalCal,
            lunchTotalCal: lunchTotalCal,
            dinnerTotalCF: dinnerTotalCF,
            dinnerTotalCal: dinnerTotalCal,
            othersSnackCF: othersTotalCF,
            othersSnackCal: othersTotalCal,
            totalCF: totalCF,
            totalCal: totalCal,
            lunch_curry_type: lunch_curry_type,
            dinner_curry_type: dinner_curry_type
        });
    }catch (error) {
        console.error("Error in food submission:", error);
        res.render("food.ejs", {
          error: "An error occurred while processing your submission"
        });
    }

});

app.get("/water", requireLogin, (req, res) => {
    res.render("water.ejs");
});

app.post("/water", checkDailySubmission('water_submissions'), async(req, res) => {

    try{
        console.log(req.body);

        const glasses_count = req.body["glasses_count"];
        const drinking_water_source = req.body["drinking_water_source"];
        const meals_count = req.body["meals_count"];
        const bath_count = req.body["bath_count"];
        const bathing_water_source = req.body["bathing_water_source"];
        const washroom_count = req.body["washroom_count"];
        const outfits_count = req.body["outfits_count"];



        const glassSize = 0.25;
        const waterPerMeal = 1.5;
        const bathWater = 25;
        const waterPerFlush = 7;
        const waterPerOutfit = 8;
        const remainingLiters = 50;

        const drinkingWaterSourceEF = {
            electronic_water_filter: 0.011,
            manual_water_filter: 0.002,
            boiling_water: 0.0008,
            municipal_tap_water: 0.04
        }

        const bathingWaterSourceEF = {
            municipal_water: 0.0009,
            desalinated_water: 0.008,
            ground_water: 0.0017,
            municipal_and_ground_water: 0.0015
        }

        let drinkingCF = 0;
        let cookingCF = 0;
        let bathingCF = 0;
        let washroomCF = 0;
        let laundaryCF = 0;
        let remainingCF = 0;

        let drinkingWaterConsumption = (glassSize * glasses_count);
        let cookingWaterConsumption = (waterPerMeal * meals_count);
        let bathingWaterConsumption = (bathWater * bath_count);
        let washroomWaterConsumption = (waterPerFlush * washroom_count);
        let laundaryWaterConsumption = (waterPerOutfit * outfits_count);

        drinkingCF = drinkingWaterConsumption * drinkingWaterSourceEF[drinking_water_source];

        cookingCF = cookingWaterConsumption * drinkingWaterSourceEF[drinking_water_source];

        bathingCF = bathingWaterConsumption * bathingWaterSourceEF[bathing_water_source];

        washroomCF = washroomWaterConsumption * bathingWaterSourceEF[bathing_water_source];

        laundaryCF = laundaryWaterConsumption * bathingWaterSourceEF[bathing_water_source];

        remainingCF = remainingLiters * bathingWaterSourceEF[bathing_water_source];

        let totalWaterCFPerDay = drinkingCF + cookingCF + bathingCF + washroomCF + laundaryCF + remainingCF;
        let totalWaterCFPerYear = totalWaterCFPerDay * 365;

        // Current date
        const currentDate = new Date().toISOString().split('T')[0];

        // Store all user inputs and carbon footprint in the database
        await db.query(
            `INSERT INTO water_data (
                user_id,
                submission_date,
                glasses_count,
                drinking_water_source,
                meals_count,
                bath_count,
                bathing_water_source,
                washroom_count,
                outfits_count,
                drinking_water_consumption,
                cooking_water_consumption,
                bathing_water_consumption,
                washroom_water_consumption,
                laundry_water_consumption,
                drinking_cf,
                cooking_cf,
                bathing_cf,
                washroom_cf,
                laundry_cf,
                remaining_cf,
                total_cf
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)`,
            [
                req.session.userId,
                currentDate,
                glasses_count,
                drinking_water_source ? (typeof drinking_water_source === 'object' ? JSON.stringify(drinking_water_source).replace(/[{}"]/g, '') : drinking_water_source) : null,
                meals_count,
                bath_count,
                bathing_water_source? (typeof bathing_water_source === 'object' ? JSON.stringify(bathing_water_source).replace(/[{}"]/g, '') : bathing_water_source) : null,
                washroom_count,
                outfits_count,
                drinkingWaterConsumption,
                cookingWaterConsumption,
                bathingWaterConsumption,
                washroomWaterConsumption,
                laundaryWaterConsumption,
                drinkingCF,
                cookingCF,
                bathingCF,
                washroomCF,
                laundaryCF,
                remainingCF,
                totalWaterCFPerDay
            ]
        );

        // After successful calculation, record the submission
        await db.query(
            "INSERT INTO water_submissions (user_id, submission_date) VALUES ($1, $2)",
            [req.session.userId, currentDate]
        );


        res.render("water.ejs", {
            drinkingWaterConsumption: drinkingWaterConsumption,
            drinking_water_source: drinking_water_source, // Add this (e.g., "manual_water_filter")
            
            cookingWaterConsumption: cookingWaterConsumption,
            meals_count: meals_count, // Add this (e.g., 2)
            
            bathingWaterConsumption: bathingWaterConsumption,
            bath_count: bath_count, // Add this (e.g., 1)
            bathing_water_source: bathing_water_source, // Add this (e.g., "municipal_water")
            
            washroomWaterConsumption: washroomWaterConsumption,
            washroom_count: washroom_count, // Add this (e.g., 5)
            
            laundaryWaterConsumption: laundaryWaterConsumption,
            outfits_count: outfits_count, // Add this (e.g., 1)
            
            totalWaterCFPerDay: totalWaterCFPerDay,
            totalWaterCFPerYear: totalWaterCFPerYear
        });
    }catch (error) {
        console.error("Error in water submission:", error);
        res.render("water.ejs", {
          error: "An error occurred while processing your submission"
        });
    }
    
});

app.get("/electronics", requireLogin, (req, res) => {
    res.render("electronics.ejs");
});

app.post("/electronics", checkDailySubmission('electronics_submissions'), async(req, res) => {

    try{
        console.log(req.body);

        const device_type = req.body["device_type"];
        const device_weight = req.body["device_weight"];
        const television_size = req.body["television_size"];
        const device_country = req.body["device_country"];
        const usage_duration = req.body["usage_duration"];
        const electricity_source = req.body["electricity_source"];
    
        const materialCarbonFootprint = { //Kg co2
            laptop: 11.57,
            mobile: 1.34,
            air_conditioner: 252,
            refrigerator: 331,
            washing_machine: 231,
            watch: 0.7
        }
    
        const manufacturingCarbonFootprint = { //Kg co2
            laptop: 10,
            mobile: 3.5,
            air_conditioner: 160,
            refrigerator: 320,
            washing_machine: 280,
            watch: 2
        }
    
        const eolCarbonFootprint = {
            laptop: -0.15,
            mobile: -0.15,
            air_conditioner: 0,
            refrigerator: 0,
            washing_machine: -10.5,
            watch: 0.005,
        }
    
        const tvMaterialCF = { //Kg co2
            twentyfour: 31,
            thirtytwo: 48,
            fortythree: 71,
            fiftyfive: 98,
            sixtyfive: 135,
            seventyfive: 182
        }
    
        const tvManufacturingCF = { //Kg co2
            twentyfour: 53.5,
            thirtytwo: 84,
            fortythree: 123.5,
            fiftyfive: 171,
            sixtyfive: 234.5,
            seventyfive: 317
        }
    
        const tvEolCF = {
            twentyfour: 0,
            thirtytwo: 0,
            fortythree: 0,
            fiftyfive: 0,
            sixtyfive: 0,
            seventyfive: 0
        }
    
        const deviceWeights = {
            air_conditioner: 40,
            refrigerator: 80,
            washing_machine: 70,
            watch: 0.1
        }
    
        const tvWeights = { //Kg
            twentyfour: 5,
            thirtytwo: 7,
            fortythree: 11,
            fiftyfive: 16.5,
            sixtyfive: 22,
            seventyfive: 29
        }
    
        const inlandDistanceTravelled = {
            china: 1450,
            vietnam: 1350,
            south_korea: 375,
            united_states: 575,
            taiwan: 310
        }
    
        const inlandTransportationEF = {
            china: 0.00006,
            vietnam: 0.00015,
            south_korea: 0.000065,
            united_states: 0.00009,
            taiwan: 0.000065
        }
    
        const seadistanceTravelled = { //Km
            china: 6390,
            vietnam: 4165,
            south_korea: 6760,
            united_states: 20650,
            taiwan: 5650
        }
    
        const seaTransportationEF = 0.00002; //Kg co2/km
    
        const outlandDistanceTravelled = 650; //Km
    
        const outlandTransportationEF = 0.0001; //Kg co2/Km
    
        const avgPowerConsumption = {
            laptop: 0.06,
            mobile: 0.006,
            air_conditioner: 2.25,
            refrigerator: 0.2,
            washing_machine: 1,
            watch: 0.0005,
        }
    
        const avgTvPowerConsumption = { 
            twentyfour: 0.030,  // 30 watts
            thirtytwo: 0.042,  // 42 watts
            fortythree: 0.070,  // 70 watts
            fiftyfive: 0.105,  // 105 watts
            sixtyfive: 0.135,  // 135 watts
            seventyfive: 0.175   // 175 watts
        }
    
        const electricityEmissionFactors = {
            coal: 0.8,       // kg CO₂ per kWh
            naturalGas: 0.4, // kg CO₂ per kWh
            renewable: 0,         // No emissions
            mix: 0.5
        }
    
        const lifespanYears = {
            laptop: 5,
            mobile: 3,
            air_conditioner: 10,
            refrigerator: 15,
            washing_machine: 10,
            watch: 5,
            television: 8
        }
    
        const totalHoursUsedInLifetime = usage_duration* 365 * lifespanYears[device_type] ;
    
        let totalCarbonFootprint = 0;
        let transportationCarbonFootprint = 0;
        let usageCarbonFootprint = 0;
    
        const calculateOutLandDistanceTravelled = (device_country) => {
            return (((inlandDistanceTravelled[device_country] * inlandTransportationEF[device_country]) 
            + (seadistanceTravelled[device_country] * seaTransportationEF) + 
            (outlandDistanceTravelled * outlandTransportationEF)));
        }
        
        if(device_country === "india" && (device_type === "mobile" || device_type === "laptop")){
            transportationCarbonFootprint = outlandDistanceTravelled * outlandTransportationEF * device_weight;
        }
        else if(device_country === "india" && device_type === "television"){
            transportationCarbonFootprint = outlandDistanceTravelled * outlandTransportationEF * tvWeights[television_size];
        }
        else if(device_country === "india"){
            transportationCarbonFootprint = outlandDistanceTravelled * outlandTransportationEF * deviceWeights[device_type];
        }
        else if(device_type === "mobile" || device_type === "laptop"){
            transportationCarbonFootprint = calculateOutLandDistanceTravelled(device_country) * device_weight;
        }
        else if(device_type === "television"){
            transportationCarbonFootprint = calculateOutLandDistanceTravelled(device_country) * tvWeights[television_size];
        }
        else{
            transportationCarbonFootprint = calculateOutLandDistanceTravelled(device_country) * deviceWeights[device_type];
        }
    
        if(device_type === "television"){
            usageCarbonFootprint = avgTvPowerConsumption[television_size] * totalHoursUsedInLifetime * electricityEmissionFactors[electricity_source];
        }
        else{
            usageCarbonFootprint = avgPowerConsumption[device_type] * totalHoursUsedInLifetime * electricityEmissionFactors[electricity_source];
        }
    
        if(device_type === "television"){
            totalCarbonFootprint = tvMaterialCF[television_size] + tvManufacturingCF[television_size] + tvEolCF[television_size] + transportationCarbonFootprint + usageCarbonFootprint;
        }
        else{
            totalCarbonFootprint = materialCarbonFootprint[device_type] + manufacturingCarbonFootprint[device_type] + eolCarbonFootprint[device_type] + transportationCarbonFootprint + usageCarbonFootprint;
        }
        
        console.log(transportationCarbonFootprint);
        console.log(usageCarbonFootprint);

        // Inside your existing app.post("/electronics") route, add this before rendering the response:

        // Current date
        const currentDate = new Date().toISOString().split('T')[0];

        // Insert all electronics data
        await db.query(
            `INSERT INTO electronics_data (
                user_id,
                submission_date,
                device_type,
                device_weight,
                television_size,
                device_country,
                usage_duration,
                electricity_source,
                material_cf,
                manufacturing_cf,
                eol_cf,
                transportation_cf,
                usage_cf,
                total_cf
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
            [
                req.session.userId,
                currentDate,
                device_type,
                (device_type === "mobile" || device_type === "laptop") ? device_weight : null,
                device_type === "television" ? television_size : null,
                device_country,
                usage_duration,
                electricity_source ? (typeof electricity_source === 'object' ? JSON.stringify(electricity_source).replace(/[{}"]/g, '') : electricity_source) : null,
                device_type === "television" ? tvMaterialCF[television_size] : materialCarbonFootprint[device_type],
                device_type === "television" ? tvManufacturingCF[television_size] : manufacturingCarbonFootprint[device_type],
                device_type === "television" ? tvEolCF[television_size] : eolCarbonFootprint[device_type],
                transportationCarbonFootprint,
                usageCarbonFootprint,
                totalCarbonFootprint
            ]
        );
    
        await db.query(
            "INSERT INTO electronics_submissions (user_id, submission_date) VALUES ($1, $2)",
            [req.session.userId, new Date().toISOString().split('T')[0]]
          );

        // Then render the template with all calculated values
        // After all your calculations, just render the page with all existing variables
        res.render("electronics.ejs", {
            device_type,
            device_country,
            usage_duration,
            electricity_source,
            materialCarbonFootprint,
            manufacturingCarbonFootprint,
            eolCarbonFootprint,
            lifespanYears,
            totalHoursUsedInLifetime,
            totalCarbonFootprint,
            transportationCarbonFootprint,
            usageCarbonFootprint
        });
    }catch (error) {
        console.error("Error in electronics submission:", error);
        res.render("electronics.ejs", {
          error: "An error occurred while processing your submission"
        });
      }
    
});

app.get("/fashion", requireLogin, (req, res) => {
    res.render("fashion.ejs")
});

app.post("/fashion", checkDailySubmission('fashion_submissions'), async (req, res) =>{

    try{

        const menCapSurfaceAreas = {
            XS: 0.55,
            S: 0.56,
            M: 0.58,
            L: 0.59,
            XL:	0.60,
            XXL: 0.61,	
            XXXL: 0.62
        }
        const menCoatSurfaceAreas = {
            XS: 1.90,
            S: 1.95,
            M: 2.05,
            L: 2.15,
            XL:	2.25,
            XXL: 2.35,	
            XXXL: 2.45
        }
        const menJacketSurfaceAreas = {
            XS: 1.35,
            S: 1.38,
            M: 1.44,
            L: 1.50,
            XL:	1.56,
            XXL: 1.62,	
            XXXL: 1.68
        }
        const menShirtSurfaceAreas = {
            XS: 1.10,
            S: 1.15,
            M: 1.20,
            L: 1.25,
            XL:	1.30,
            XXL: 1.35,	
            XXXL: 1.40
        }
        const menShortsSurfaceAreas = {
            XS: 0.75,
            S: 0.80,
            M: 0.85,
            L: 0.90,
            XL: 0.95,
            XXL: 1.00,
            XXXL: 1.05
        }
        
        const menSocksSurfaceAreas = {
            XS: 0.10,
            S: 0.11,
            M: 0.12,
            L: 0.13,
            XL: 0.14,
            XXL: 0.15,
            XXXL: 0.16
        }
        
        const menSuitSurfaceAreas = {
            XS: 2.70,
            S: 2.85,
            M: 2.97,
            L: 3.10,
            XL: 3.25,
            XXL: 3.40,
            XXXL: 3.55
        }
        
        const menSweaterSurfaceAreas = {
            XS: 1.15,
            S: 1.20,
            M: 1.27,
            L: 1.35,
            XL: 1.42,
            XXL: 1.50,
            XXXL: 1.58
        }
        
        const menTshirtSurfaceAreas = {
            XS: 0.80,
            S: 0.83,
            M: 0.87,
            L: 0.91,
            XL: 0.95,
            XXL: 0.99,
            XXXL: 1.03
        }
        
        const menTraditionalAttireSurfaceAreas = {
            XS: 1.90,
            S: 1.98,
            M: 2.06,
            L: 2.14,
            XL: 2.22,
            XXL: 2.30,
            XXXL: 2.38
        }
        
        const menTrousersSurfaceAreas = {
            XS: 1.40,
            S: 1.46,
            M: 1.53,
            L: 1.60,
            XL: 1.67,
            XXL: 1.74,
            XXXL: 1.81
        }
        
        const menUnderwearSurfaceAreas = {
            XS: 0.50,
            S: 0.53,
            M: 0.57,
            L: 0.61,
            XL: 0.65,
            XXL: 0.69,
            XXXL: 0.73
        }
    
        const womenBlouseSurfaceAreas = {
            XS: 0.73,
            S: 0.76,
            M: 0.79,
            L: 0.82,
            XL: 0.85,
            XXL: 0.88,
            XXXL: 0.91
        }
        
        const womenCoatSurfaceAreas = {
            XS: 1.60,
            S: 1.65,
            M: 1.75,
            L: 1.85,
            XL: 1.95,
            XXL: 2.05,
            XXXL: 2.15
        }
        
        const womenDressSurfaceAreas = {
            XS: 1.35,
            S: 1.40,
            M: 1.49,
            L: 1.58,
            XL: 1.67,
            XXL: 1.76,
            XXXL: 1.85
        }
        
        const womenJacketSurfaceAreas = {
            XS: 1.15,
            S: 1.19,
            M: 1.23,
            L: 1.27,
            XL: 1.31,
            XXL: 1.35,
            XXXL: 1.39
        }
        
        const womenPantSurfaceAreas = {
            XS: 1.55,
            S: 1.62,
            M: 1.69,
            L: 1.76,
            XL: 1.83,
            XXL: 1.90,
            XXXL: 1.97
        }
        
        const womenSalwarKameezSurfaceAreas = {
            XS: 4.00,
            S: 4.05,
            M: 4.15,
            L: 4.25,
            XL: 4.35,
            XXL: 4.45,
            XXXL: 4.55
        }
        
        const womenSareeSurfaceAreas = {
            XS: 7.15,
            S: 7.20,
            M: 7.26,
            L: 7.32,
            XL: 7.38,
            XXL: 7.44,
            XXXL: 7.50
        }
        
        const womenScarvesSurfaceAreas = {
            XS: 0.75,
            S: 0.80,
            M: 0.88,
            L: 0.96,
            XL: 1.04,
            XXL: 1.12,
            XXXL: 1.20
        }
        
        const womenSkirtSurfaceAreas = {
            XS: 0.95,
            S: 1.03,
            M: 1.11,
            L: 1.19,
            XL: 1.27,
            XXL: 1.35,
            XXXL: 1.43
        }
        
        const womenSweaterSurfaceAreas = {
            XS: 0.95,
            S: 0.98,
            M: 1.02,
            L: 1.06,
            XL: 1.10,
            XXL: 1.14,
            XXXL: 1.18
        }
        
        const womenUnderwearSurfaceAreas = {
            XS: 0.40,
            S: 0.42,
            M: 0.45,
            L: 0.48,
            XL: 0.51,
            XXL: 0.54,
            XXXL: 0.57
        }
    
        const menAdditionalWeights = {
            cap: 0.005,
            coat: 0.059,
            jacket:  0.041,
            shirt: 0.013,
            shorts:  0.013,
            socks: 0.002,
            suit: 0.111,
            sweater: 0.013,
            t_shirt: 0.013,
            traditional_attire: 0.022,
            trousers: 0.036,
            underwear: 0.005
        }
    
        const womenAdditionalWeights = {
            blouse: 0.013,
            coat: 0.059,
            dress: 0.022,
            jacket: 0.041,
            pant: 0.036,
            salwar_kameez: 0.033,
            saree: 0.022,
            scarves: 0.005,
            skirt: 0.013,
            sweater: 0.013,
            underwear: 0.005
        }
    
        const fabricDensities = {
            acrylic: 0.200,  // Average 200 gsm
            cotton: 0.200,   // Average 200 gsm
            denim: 0.500,    // Average 500 gsm
            leather: 0.750,  // Average 750 gsm
            linen: 0.150,    // Average 150 gsm
            nylon: 0.150,    // Average 150 gsm
            polyester: 0.150,// Average 150 gsm
            silk: 0.100,     // Average 100 gsm
            wool: 0.400      // Average 400 gsm
        }
    
        const materialEmissionFactors = {
            acrylic: 21.1,  
            cotton: 6.5,   
            denim: 12.5,    
            leather: 75,  
            linen: 3,    
            nylon: 20,    
            polyester: 7.2,
            silk: 55,     
            wool: 25      
        }
    
        const menGarmentManufacturingEmissionFactors = {
            cap: 1.0,
            coat: 2.0,
            jacket: 1.8,
            shirt: 1.2,
            shorts: 1.0,
            socks: 0.5,
            suit: 2.0,
            sweater: 1.5,
            t_shirt: 0.8,
            traditional_attire: 1.5,
            trousers: 1.3,
            underwear: 0.5
        }
    
        const womenGarmentManufacturingEmissionFactors = {
            blouse: 1.2,
            coat: 2.0,
            dress: 1.5,
            jacket: 1.8,
            pant: 1.3,
            salwar_kameez: 1.6,
            saree: 1.7,
            scarves: 0.5,
            skirt: 1.0,
            sweater: 1.5,
            underwear: 0.5
        }
    
        const inlandDistanceTravelled = {
            china: 1450,
            vietnam: 1350,
            bangladesh: 100,
            united_states: 575,
            italy: 150,
            india: 650
        }
    
        const inlandTransportationEF = {
            china: 0.06,
            vietnam: 0.10,
            bangladesh: 0.10,
            united_states: 0.05,
            italy: 0.05,
            india: 0.10
        }
    
        const seadistanceTravelled = { //Km
            china: 6390,
            vietnam: 4165,
            bangladesh: 1200,
            united_states: 20650,
            italy: 6500,
            india: 0
        }
    
        const seaTransportationEF = 0.015; //Kg co2/km
    
        const outlandDistanceTravelled = 650; //Km
    
        const outlandTransportationEF = 0.10; //Kg co2/Km
    
        const additionalWeightEF = 4.5;
    
        const COAL_ELECTRICITY_FACTOR = 0.9; // kg CO2e/kWh
        const WATER_EMISSION_FACTOR = 0.001; // kg CO2e/liter
        const DETERGENT_EMISSION_FACTOR = 1.5; // kg CO2e/kg
        const MONTHS_IN_LIFETIME = 36; // 2 years
        const MACHINE_WATER_USAGE = 50; // liters per wash
        const MACHINE_DETERGENT_USAGE = 0.075; // kg per wash
        const HAND_WATER_USAGE = 55; // liters per wash
        const HAND_DETERGENT_USAGE = 0.05; // kg per wash
        const CLOTHES_PER_WASH = 24;
    
        const averageEOLEmissionFactors = {
            "acrylic": 0.9,
            "cotton": 1.39,
            "denim": 1.25,
            "leather": 1.15,
            "linen": 1.29,
            "nylon": 0.88,
            "polyester": 0.75,
            "silk": 1.15,
            "wool": 1.11
        }
    
        const gender = req.body["gender"];
        const men_garment = req.body["men_garment"];
        const women_garment = req.body["women_garment"];
        const material = req.body["material"];
        const size = req.body["size"];
        const garment_country = req.body["garment_country"];
        const wash_count = req.body["wash_count"];
        const washing_type = req.body["washing_type"];
    
        console.log(req.body);
    
        let totalCarbonFootprint = 0;
        let materialCarbonFootprint = 0;
        let manufacturingCarbonFootprint = 0;
        let transportationCarbonFootprint = 0;
        let usageCarbonFootprint = 0;
        let eolCarbonFootprint = 0;
    
        let materialWeight = 0;
    
        if(gender === "men"){
            switch (men_garment) {
                case "cap":
                    materialWeight = menCapSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "coat":
                    materialWeight = menCoatSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "jacket":
                    materialWeight = menJacketSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "shirt":
                    materialWeight = menShirtSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "shorts":
                    materialWeight = menShortsSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "socks":
                    materialWeight = menSocksSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "suit":
                    materialWeight = menSuitSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "sweater":
                    materialWeight = menSweaterSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "t_shirt":
                    materialWeight = menTshirtSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "traditional_attire":
                    materialWeight = menTraditionalAttireSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "trousers":
                    materialWeight = menTrousersSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "underwear":
                    materialWeight = menUnderwearSurfaceAreas[size] * fabricDensities[material];
                    break;
            
                default:
                    break;
            }
        }
        else{
            switch (women_garment) {
                case "blouse":
                    materialWeight = womenBlouseSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "coat":
                    materialWeight = womenCoatSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "dress":
                    materialWeight = womenDressSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "jacket":
                    materialWeight = womenJacketSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "pant":
                    materialWeight = womenPantSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "salwar_kameez":
                    materialWeight = womenSalwarKameezSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "saree":
                    materialWeight = womenSareeSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "scarves":
                    materialWeight = womenScarvesSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "skirt":
                    materialWeight = womenSkirtSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "sweater":
                    materialWeight = womenSweaterSurfaceAreas[size] * fabricDensities[material];
                    break;
                case "underwear":
                    materialWeight = womenUnderwearSurfaceAreas[size] * fabricDensities[material];
                    break;
            
                default:
                    break;
            }
        }
    
        const menTotalWeight = materialWeight + menAdditionalWeights[men_garment];
        const womenTotalWeight = materialWeight + womenAdditionalWeights[women_garment];
        console.log(menTotalWeight);
        console.log(womenTotalWeight);
    
        if(gender === "men"){
            materialCarbonFootprint = (materialWeight * materialEmissionFactors[material]) + 
            (additionalWeightEF * menAdditionalWeights[men_garment]);
        }
        else{
            materialCarbonFootprint = (materialWeight * materialEmissionFactors[material]) + 
            (additionalWeightEF * womenAdditionalWeights[women_garment]);
        }
    
        const calculateOutLandDistanceTravelled = (garment_country) => {
            return (((inlandDistanceTravelled[garment_country] * inlandTransportationEF[garment_country]) 
            + (seadistanceTravelled[garment_country] * seaTransportationEF) + 
            (outlandDistanceTravelled * outlandTransportationEF)));
        }
       
        if(gender === "men"){
            manufacturingCarbonFootprint = menTotalWeight * menGarmentManufacturingEmissionFactors[men_garment]; 
        }
        else{
            manufacturingCarbonFootprint = womenTotalWeight * womenGarmentManufacturingEmissionFactors[women_garment];
        }
    
        if(garment_country === "india" && gender === "men"){
            transportationCarbonFootprint = inlandDistanceTravelled["india"] * inlandTransportationEF["india"] * menTotalWeight;
        }
        else if(garment_country === "india"){
            transportationCarbonFootprint = inlandDistanceTravelled["india"] * inlandTransportationEF["india"] * womenTotalWeight;        
        }
        else if(gender === "men"){
            transportationCarbonFootprint = calculateOutLandDistanceTravelled(garment_country) * menTotalWeight;
        }
        else{
            transportationCarbonFootprint = calculateOutLandDistanceTravelled(garment_country) * womenTotalWeight;
        }
    
        
    
        if(washing_type === "washing_machine"){
            const electricalEmissions = 1.1 * COAL_ELECTRICITY_FACTOR;
            const washingMachineWaterEF = WATER_EMISSION_FACTOR * MACHINE_WATER_USAGE;
            const washingMachineDetergentEF = DETERGENT_EMISSION_FACTOR * MACHINE_DETERGENT_USAGE;
            let usageCarbonFootprintPerCloth = 0;
            let usageCarbonFootprintPerMonth = 0;
            let usageCarbonFootprintInLifeTime = 0;
    
            usageCarbonFootprintPerCloth = (electricalEmissions + washingMachineWaterEF + washingMachineDetergentEF) / CLOTHES_PER_WASH;
            usageCarbonFootprintPerMonth = usageCarbonFootprintPerCloth * wash_count;
            usageCarbonFootprintInLifeTime = usageCarbonFootprintPerMonth * MONTHS_IN_LIFETIME;
    
            usageCarbonFootprint = usageCarbonFootprintInLifeTime;
        }
        else{
            const handWashedWaterEF = WATER_EMISSION_FACTOR * HAND_WATER_USAGE;
            const handWashedDetergentEF = DETERGENT_EMISSION_FACTOR * HAND_DETERGENT_USAGE;
            let usageCarbonFootprintPerCloth = 0;
            let usageCarbonFootprintPerMonth = 0;
            let usageCarbonFootprintInLifeTime = 0;
    
            usageCarbonFootprintPerCloth = (handWashedWaterEF + handWashedDetergentEF) / CLOTHES_PER_WASH;
            usageCarbonFootprintPerMonth = usageCarbonFootprintPerCloth * wash_count;
            usageCarbonFootprintInLifeTime = usageCarbonFootprintPerMonth * MONTHS_IN_LIFETIME;
    
            usageCarbonFootprint = usageCarbonFootprintInLifeTime;
        }
    
        if(gender === "men"){
            eolCarbonFootprint = menTotalWeight * averageEOLEmissionFactors[material];
        }
        else{
            eolCarbonFootprint = womenTotalWeight * averageEOLEmissionFactors[material];
        }
    
        totalCarbonFootprint = materialCarbonFootprint + manufacturingCarbonFootprint + 
        transportationCarbonFootprint + usageCarbonFootprint + eolCarbonFootprint;
    
        const currentDate = new Date().toISOString().split('T')[0];

        // Store all user inputs and carbon footprint in the database
        await db.query(
            `INSERT INTO fashion_data (
                user_id, 
                submission_date, 
                gender, 
                men_garment, 
                women_garment, 
                material, 
                size, 
                garment_country, 
                wash_count, 
                washing_type, 
                material_cf, 
                manufacturing_cf, 
                transportation_cf, 
                usage_cf, 
                eol_cf, 
                total_cf
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
                req.session.userId, 
                currentDate,
                gender ? (typeof gender === 'object' ? JSON.stringify(gender).replace(/[{}"]/g, '') : gender) : null,
                men_garment ? (typeof men_garment === 'object' ? JSON.stringify(men_garment).replace(/[{}"]/g, '') : men_garment) : null,
                women_garment ? (typeof women_garment === 'object' ? JSON.stringify(women_garment).replace(/[{}"]/g, '') : women_garment) : null,
                material ? (typeof material === 'object' ? JSON.stringify(material).replace(/[{}"]/g, '') : material) : null,
                size,
                garment_country ? (typeof garment_country === 'object' ? JSON.stringify(garment_country).replace(/[{}"]/g, '') : garment_country) : null,
                wash_count,
                washing_type ? (typeof washing_type === 'object' ? JSON.stringify(washing_type).replace(/[{}"]/g, '') : washing_type) : null,
                materialCarbonFootprint,
                manufacturingCarbonFootprint,
                transportationCarbonFootprint,
                usageCarbonFootprint,
                eolCarbonFootprint,
                totalCarbonFootprint
            ]
        );
        
        await db.query(
            "INSERT INTO fashion_submissions (user_id, submission_date) VALUES ($1, $2)",
            [req.session.userId, new Date().toISOString().split('T')[0]]
        );
    
        res.render('fashion.ejs', {
            // Form inputs
            gender,
            men_garment,
            women_garment,
            material,
            size,
            garment_country,
            wash_count,
            washing_type,
            
            // Carbon footprint calculations
            materialCarbonFootprint,
            manufacturingCarbonFootprint,
            transportationCarbonFootprint,
            usageCarbonFootprint,
            eolCarbonFootprint,
            totalCarbonFootprint,
        });
    }catch (error) {
        console.error("Error in fashion submission:", error);
        res.render("fashion.ejs", {
          error: "An error occurred while processing your submission"
        });
    }
    
});

app.get("/dashboard", (req, res) => {
    res.render("dashboard.ejs");
});

app.get("/logout", (req, res) => {
    // Clear only authentication-related session data
    req.session.hidden = undefined;
    req.session.emailFirstLetter = undefined;
    req.session.isLoggedIn = false;
    req.session.profileIcon = undefined;
    req.session.userId = undefined;
    
    // Save the changes and redirect
    req.session.save((err) => {
        if (err) {
            console.error("Error saving session:", err);
            return res.status(500).send("Error logging out");
        }
        res.redirect("/signin");
    });
});

app.listen(port, ()=>{
    console.log(`server is running on port: ${port}`);
});