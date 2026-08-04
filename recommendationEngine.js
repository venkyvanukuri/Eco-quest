// ============================================================
// ECOQUEST RECOMMENDATION ENGINE
// ============================================================
// Covers all 6 activities: Travel, Electricity, Food, Water,
// Electronics, Fashion
// Each unique input combination yields a tailored recommendation
// ============================================================

const RecommendationEngine = {

    // ============================================================
    // 1. TRAVEL RECOMMENDATIONS
    // ============================================================
    travel: {
        /**
         * Returns recommendations based on all travel inputs.
         * Handles: personal transport (bike/car, petrol/diesel/CNG/electric)
         *          public transport (3-wheeler, diesel bus, electric bus)
         */
        getRecommendations(data) {
            const {
                transport_type,
                vehicle_type,       // bike | car
                engine_type,        // petrol | diesel | CNG | electric
                mileage,
                battery_capacity,
                vehicle_range,
                electricity_source, // coal | natural_gas | renewable | mix
                personal_distance_travelled,
                public_distance_travelled,
                no_of_passengers,
                public_vehicle_type, // 3-wheeler | bus
                bus_type,            // diesel | electric
                passenger_estimate,  // full_standing | full | medium | few
                carbonFootprint,
                carbonFootprintPerYear
            } = data;

            const recs = [];
            const distance = parseFloat(personal_distance_travelled || public_distance_travelled || 0);
            const cf = parseFloat(carbonFootprint || 0);

            // ── Personal Transport ──────────────────────────────────
            if (transport_type === "personal_transport") {

                // ── Bike ────────────────────────────────────────────
                if (vehicle_type === "bike") {
                    if (engine_type === "petrol") {
                        const m = parseFloat(mileage || 0);
                        if (m < 40) {
                            recs.push({
                                priority: "high",
                                category: "Vehicle Efficiency",
                                title: "Your Bike's Mileage Is Below Average",
                                message: `Your petrol bike gives only ${m} km/L, which is below the average of 40–55 km/L. Service your bike regularly — clean the air filter, check tyre pressure, and tune the carburetor. This alone can improve mileage by 10–15%.`,
                                action: "Schedule a full bike service this week."
                            });
                        } else if (m >= 40 && m < 55) {
                            recs.push({
                                priority: "medium",
                                category: "Vehicle Efficiency",
                                title: "Average Mileage — Room to Improve",
                                message: `${m} km/L is decent but you can push further. Avoid aggressive acceleration, maintain steady speed, and use engine braking instead of hard braking.`,
                                action: "Try hypermiling techniques to squeeze 5–10% more out of every litre."
                            });
                        } else {
                            recs.push({
                                priority: "low",
                                category: "Vehicle Efficiency",
                                title: "Great Mileage! Maintain It",
                                message: `${m} km/L is excellent for a petrol bike. Keep servicing on schedule and maintain tyre pressure at the recommended PSI to sustain this performance.`,
                                action: "Set a calendar reminder for your next service in 3 months."
                            });
                        }
                        if (distance > 30) {
                            recs.push({
                                priority: "medium",
                                category: "Mode Switch",
                                title: "Long Daily Commute on a Petrol Bike",
                                message: `Riding ${distance} km daily on a petrol bike contributes ${cf.toFixed(2)} kg CO₂ per day. For trips over 30 km, consider sharing a ride or switching to an electric bike.`,
                                action: "Calculate if an electric bike's savings justify an upgrade within 3 years."
                            });
                        }
                        if (distance <= 5) {
                            recs.push({
                                priority: "high",
                                category: "Active Transport",
                                title: "Your Commute Is Short — Consider Walking or Cycling",
                                message: `${distance} km is walkable or cyclable! A manual bicycle or even a 15-minute walk produces zero emissions and improves cardiovascular health.`,
                                action: "Try cycling or walking 3 days this week."
                            });
                        }
                    }

                    if (engine_type === "diesel") {
                        recs.push({
                            priority: "high",
                            category: "Fuel Type",
                            title: "Diesel Bikes Emit More Per km",
                            message: `Diesel engines emit ~2.68 kg CO₂/litre vs petrol's 2.31. Your daily footprint is ${cf.toFixed(2)} kg CO₂. Consider switching to a petrol or electric bike for lower emissions and quieter operation.`,
                            action: "When upgrading, compare electric two-wheelers that qualify for FAME-II subsidies."
                        });
                    }

                    if (engine_type === "CNG") {
                        recs.push({
                            priority: "low",
                            category: "Fuel Type",
                            title: "CNG Is a Cleaner Choice — Optimise Further",
                            message: `CNG emits ~25% less CO₂ than petrol per km. Your current footprint is ${cf.toFixed(2)} kg CO₂/day. To go even lower, explore electric two-wheelers which produce zero tailpipe emissions.`,
                            action: "Check the nearest electric bike showroom and compare 3-year total cost of ownership."
                        });
                    }

                    if (engine_type === "electric") {
                        if (electricity_source === "renewable") {
                            recs.push({
                                priority: "low",
                                category: "Excellent Choice",
                                title: "Zero-Emission Electric Bike on Renewable Energy",
                                message: `You're riding an electric bike charged on renewable energy — effectively zero lifecycle emissions for your commute. You're already at the gold standard.`,
                                action: "Share your setup with friends and advocate for rooftop solar in your community."
                            });
                        } else if (electricity_source === "coal") {
                            recs.push({
                                priority: "high",
                                category: "Energy Source",
                                title: "Switch to Renewable Charging for Your E-Bike",
                                message: `Your electric bike charged on coal-based electricity still emits ${cf.toFixed(2)} kg CO₂/day. Installing even a 1 kW rooftop solar panel can charge your bike for free and eliminate this footprint entirely.`,
                                action: "Get a quote for a rooftop solar installation — payback period is typically 4–6 years."
                            });
                        } else if (electricity_source === "natural_gas") {
                            recs.push({
                                priority: "medium",
                                category: "Energy Source",
                                title: "Natural Gas Is Better — Renewable Is Best",
                                message: `Natural gas electricity emits 0.4 kg CO₂/kWh vs coal's 0.8. Your bike's footprint is ${cf.toFixed(2)} kg CO₂/day. Transitioning to renewable charging would cut this to near zero.`,
                                action: "Look into green energy tariff plans offered by your electricity distributor."
                            });
                        } else if (electricity_source === "mix") {
                            recs.push({
                                priority: "medium",
                                category: "Energy Source",
                                title: "Shift Your E-Bike Charging to Off-Peak / Solar Hours",
                                message: `On a mixed grid, charging during peak solar hours (10 AM–4 PM) gives you cleaner electrons. Your footprint is ${cf.toFixed(2)} kg CO₂/day. A smart plug timer costs under ₹500.`,
                                action: "Set your charger timer to run between 11 AM and 3 PM."
                            });
                        }
                        // Range-based recommendation
                        const range = parseFloat(vehicle_range || 0);
                        if (distance > range * 0.8) {
                            recs.push({
                                priority: "medium",
                                category: "Range Management",
                                title: "You're Using Over 80% of Your Battery Daily",
                                message: `Riding ${distance} km when your range is ${range} km means you're deep-cycling your battery daily. This reduces battery lifespan. Consider partial charging to 80% for daily use.`,
                                action: "Charge to 80% for daily commutes; only charge to 100% for long trips."
                            });
                        }
                    }
                }

                // ── Car ─────────────────────────────────────────────
                if (vehicle_type === "car") {
                    const passengers = parseInt(no_of_passengers || 1);

                    if (engine_type === "petrol") {
                        const m = parseFloat(mileage || 0);
                        if (passengers === 1) {
                            recs.push({
                                priority: "high",
                                category: "Occupancy",
                                title: "Solo Petrol Car Commute Has High Per-Person Emissions",
                                message: `Driving alone means 100% of the car's emissions fall on you — ${cf.toFixed(2)} kg CO₂/day. Adding just one more passenger halves your personal footprint instantly.`,
                                action: "Join or start a carpooling group via apps like Quick Ride or BlaBlaCar."
                            });
                        } else if (passengers >= 2 && passengers <= 3) {
                            recs.push({
                                priority: "medium",
                                category: "Occupancy",
                                title: "Good Carpooling — Aim for Full Occupancy",
                                message: `Sharing with ${passengers} people gives you a per-person footprint of ${cf.toFixed(2)} kg CO₂/day. A 4–5 person carpool would reduce this further by ${Math.round((1 - passengers/(passengers+1))*100)}%.`,
                                action: "Invite one more colleague to join your carpool."
                            });
                        } else {
                            recs.push({
                                priority: "low",
                                category: "Occupancy",
                                title: "Excellent Occupancy — You're Sharing Effectively",
                                message: `With ${passengers} passengers, your per-person footprint is just ${cf.toFixed(2)} kg CO₂/day. That's better than most public transport in India. Keep it up!`,
                                action: "Maintain this habit and encourage others to carpool."
                            });
                        }
                        if (m < 12) {
                            recs.push({
                                priority: "high",
                                category: "Vehicle Efficiency",
                                title: "Low Fuel Efficiency — Immediate Steps to Improve",
                                message: `${m} km/L is below the average car mileage of 14–18 km/L. This increases costs and emissions. Check: tyre pressure, air filter, wheel alignment, and avoid idling.`,
                                action: "Book a full car service to diagnose efficiency losses."
                            });
                        }
                        if (distance > 50) {
                            recs.push({
                                priority: "high",
                                category: "Commute Distance",
                                title: "Your Daily Commute Is Exceptionally Long",
                                message: `Driving ${distance} km daily in a petrol car results in ${(cf * 365).toFixed(0)} kg CO₂/year. Consider remote work options, relocating closer to your workplace, or switching to hybrid/EV for long-distance commutes.`,
                                action: "Negotiate 2–3 work-from-home days per week to cut weekly emissions by 40–60%."
                            });
                        }
                    }

                    if (engine_type === "diesel") {
                        recs.push({
                            priority: "high",
                            category: "Fuel Type",
                            title: "Diesel Car — High Emissions and Particulate Matter",
                            message: `Diesel emits 2.68 kg CO₂/litre plus NOx and particulate matter harmful to health. Your footprint is ${cf.toFixed(2)} kg CO₂/day. When it's time to upgrade, hybrid or electric cars offer dramatically lower impact.`,
                            action: "Use the VAHAN portal to check if your diesel vehicle is nearing end-of-registration restrictions in your city."
                        });
                        if (parseInt(no_of_passengers || 1) === 1) {
                            recs.push({
                                priority: "high",
                                category: "Occupancy",
                                title: "Solo Diesel Car — Double Impact",
                                message: `Solo diesel driving compounds both high per-litre emissions and full per-person allocation. Your ${cf.toFixed(2)} kg CO₂/day could be halved by carpooling.`,
                                action: "Start carpooling immediately — even 2 days a week makes a measurable difference."
                            });
                        }
                    }

                    if (engine_type === "CNG") {
                        recs.push({
                            priority: "low",
                            category: "Fuel Type",
                            title: "CNG Is a Good Interim Step — Consider EV Next",
                            message: `CNG reduces CO₂ vs petrol/diesel by ~25–30%. Your footprint is ${cf.toFixed(2)} kg CO₂/day. For the next upgrade, electric vehicles charged on renewable energy would reduce this to near zero.`,
                            action: "Track your monthly CNG spend and compare with EV running costs using an online calculator."
                        });
                        if (distance > 40) {
                            recs.push({
                                priority: "medium",
                                category: "Range Planning",
                                title: "Long CNG Commute — Plan Refuelling Smartly",
                                message: `At ${distance} km/day, ensure you have at least 2 CNG stations on your route to avoid unnecessary detours that add emissions.`,
                                action: "Bookmark your nearest 3 CNG stations using the IndianOil app."
                            });
                        }
                    }

                    if (engine_type === "electric") {
                        if (electricity_source === "coal") {
                            recs.push({
                                priority: "high",
                                category: "Energy Source",
                                title: "Electric Car, Coal Power — Upgrade Your Energy Source",
                                message: `Your EV charged on coal still emits ${cf.toFixed(2)} kg CO₂/day. Installing a 3 kW rooftop solar system (average ₹1.5–2L) can power your daily commute for 20–25 years with no fuel cost.`,
                                action: "Apply for a PM Surya Ghar subsidy to reduce solar installation cost by 40%."
                            });
                        } else if (electricity_source === "renewable") {
                            recs.push({
                                priority: "low",
                                category: "Excellent Choice",
                                title: "The Greenest Commute Possible",
                                message: `Electric car + renewable energy = virtually zero tailpipe AND zero grid emissions. You're a role model for sustainable transport in India.`,
                                action: "Document your monthly savings and share on social media to inspire others."
                            });
                        } else if (electricity_source === "natural_gas") {
                            recs.push({
                                priority: "medium",
                                category: "Energy Source",
                                title: "Natural Gas Electricity Is Cleaner — Go Full Renewable",
                                message: `Your EV emits ${cf.toFixed(2)} kg CO₂/day on natural gas electricity. Switching to renewable charging (solar or green tariff) would reduce this by up to 90%.`,
                                action: "Contact your DISCOM about a green energy tariff option."
                            });
                        } else {
                            recs.push({
                                priority: "medium",
                                category: "Energy Source",
                                title: "Mixed Grid EV — Time Your Charging Wisely",
                                message: `On a mixed grid, your EV emits ${cf.toFixed(2)} kg CO₂/day. Charging during solar peak hours or at night (when renewable share can be higher in some grids) lowers your actual impact.`,
                                action: "Install a smart EV charger with scheduling to optimize clean-energy charging."
                            });
                        }
                    }
                }
            }

            // ── Public Transport ────────────────────────────────────
            if (transport_type === "public_transport") {

                if (public_vehicle_type === "3-wheeler") {
                    recs.push({
                        priority: "medium",
                        category: "Mode Upgrade",
                        title: "3-Wheeler Has Higher Per-Km Emissions Than Buses",
                        message: `Auto-rickshaws emit ~0.10 kg CO₂/km per passenger. If a bus route covers your journey, switching can reduce your footprint by 60–70%.`,
                        action: "Check if APSRTC/GSRTC covers your route at a comparable time."
                    });
                    if (distance < 3) {
                        recs.push({
                            priority: "high",
                            category: "Active Transport",
                            title: "Short Auto Ride — Walk or Cycle Instead",
                            message: `${distance} km is easily walkable (30 min) or cyclable (12 min). Zero emissions and free exercise!`,
                            action: "Walk or cycle this distance 4 days a week and track your savings."
                        });
                    }
                }

                if (public_vehicle_type === "bus") {
                    if (bus_type === "diesel") {
                        if (passenger_estimate === "few") {
                            recs.push({
                                priority: "high",
                                category: "Bus Occupancy",
                                title: "Low Occupancy Diesel Bus — Higher Per-Passenger Footprint",
                                message: `A diesel bus with few passengers means each person bears a larger share of emissions. Your footprint is ${cf.toFixed(2)} kg CO₂/day. Advocate to your local transport authority for better-timed routes to increase occupancy.`,
                                action: "Travel during peak hours when buses are fuller for a lower per-person footprint."
                            });
                        } else if (passenger_estimate === "medium") {
                            recs.push({
                                priority: "low",
                                category: "Transport Choice",
                                title: "Diesel Bus — Good Choice, Electric Would Be Better",
                                message: `A moderately full diesel bus is already much cleaner than a solo car. Your footprint is ${cf.toFixed(2)} kg CO₂/day. As cities electrify fleets, your footprint will automatically decrease.`,
                                action: "Support local EV bus initiatives by providing feedback to your city's transport department."
                            });
                        } else if (passenger_estimate === "full" || passenger_estimate === "full_standing") {
                            recs.push({
                                priority: "low",
                                category: "Excellent Transport Choice",
                                title: "Full Diesel Bus — Among the Lowest Per-Person Footprints",
                                message: `A full bus has one of the lowest per-passenger carbon footprints of any motorised transport. At ${cf.toFixed(2)} kg CO₂/day, you're already making a sustainable choice.`,
                                action: "Encourage friends and family to take the bus instead of cars."
                            });
                        }
                    }

                    if (bus_type === "electric") {
                        recs.push({
                            priority: "low",
                            category: "Excellent Choice",
                            title: "Electric Bus — One of the Greenest Ways to Commute",
                            message: `You're taking an electric bus, which has near-zero tailpipe emissions and low per-passenger energy use. Your footprint is ${cf.toFixed(2)} kg CO₂/day. This is outstanding.`,
                            action: "Share your commute experience with your employer to promote bus subsidies or corporate bus programs."
                        });
                        if (passenger_estimate === "few") {
                            recs.push({
                                priority: "medium",
                                category: "Occupancy Efficiency",
                                title: "Electric Bus Is Under-utilised — Spread the Word",
                                message: `Even though you're on an electric bus, low occupancy means the bus's embodied carbon isn't being amortised efficiently. Encourage colleagues and neighbours to use this route.`,
                                action: "Post about this bus route in your residential WhatsApp/Telegram group."
                            });
                        }
                    }
                }
            }

            // ── Universal distance-based recommendations ────────────
            if (distance > 0 && distance <= 2 && transport_type === "personal_transport") {
                recs.push({
                    priority: "high",
                    category: "Active Transport",
                    title: "Your Trip Is Under 2 km — Go Carless",
                    message: `${distance} km is a 20–25 minute walk or a 7-minute cycle. These trips are the easiest to eliminate from your carbon footprint entirely.`,
                    action: "Commit to walking or cycling for all trips under 2 km starting tomorrow."
                });
            }

            return recs;
        }
    },

    // ============================================================
    // 2. ELECTRICITY RECOMMENDATIONS
    // ============================================================
    electricity: {
        getRecommendations(data) {
            const { electricity_used, electricity_source, carbonFootprint, carbonFootprintPerYear, noOfTress } = data;
            const kwh = parseFloat(electricity_used || 0);
            const cf = parseFloat(carbonFootprint || 0);
            const recs = [];

            // Source-specific
            if (electricity_source === "renewable") {
                recs.push({
                    priority: "low",
                    category: "Excellent Energy Source",
                    title: "Zero Carbon Electricity — You're a Green Energy Leader",
                    message: `Using renewable energy means your ${kwh} kWh monthly consumption produces virtually zero CO₂. Your home is already carbon-neutral on electricity.`,
                    action: "Consider sharing your renewable energy journey on social media to inspire your community."
                });
                if (kwh > 300) {
                    recs.push({
                        priority: "medium",
                        category: "Energy Conservation",
                        title: "High Renewable Usage — Share Your Surplus",
                        message: `${kwh} kWh is above average even for renewable energy. If you have rooftop solar, consider net metering to feed excess power back to the grid and earn credits.`,
                        action: "Apply for DISCOM net metering to monetise surplus solar generation."
                    });
                }
            }

            if (electricity_source === "coal") {
                if (kwh <= 175) {
                    recs.push({
                        priority: "medium",
                        category: "Energy Source",
                        title: "Low Usage, But Coal is Polluting — Switch Source",
                        message: `Your ${kwh} kWh usage is efficient, but coal electricity emits 0.8 kg CO₂/kWh — the dirtiest source. Even with low usage, you generate ${cf.toFixed(0)} kg CO₂/month. Rooftop solar would eliminate this entirely.`,
                        action: "Get 3 quotes for rooftop solar. A 1 kW system covers 90–120 kWh/month on average."
                    });
                } else if (kwh > 175 && kwh <= 275) {
                    recs.push({
                        priority: "high",
                        category: "Energy Source & Usage",
                        title: "Moderate Coal Usage — Two-Pronged Action Needed",
                        message: `${kwh} kWh on coal creates ${cf.toFixed(0)} kg CO₂/month. You need both a source switch AND usage reduction. Target 20% reduction through LED lighting, star-rated appliances, and solar charging.`,
                        action: "Replace all incandescent bulbs with LEDs this week — saves 70% on lighting energy."
                    });
                    recs.push({
                        priority: "high",
                        category: "Appliance Efficiency",
                        title: "Check Your Appliances for Energy Drain",
                        message: `At ${kwh} kWh monthly, some appliance may be overconsumbing. Old refrigerators use 2–3x more than 5-star models. Identify the top 3 energy consumers in your home.`,
                        action: "Plug your main appliances into an energy monitor (₹500–1500) to identify wasteful devices."
                    });
                } else {
                    recs.push({
                        priority: "high",
                        category: "Critical Action Needed",
                        title: "High Coal Electricity Usage — Urgent Reduction Required",
                        message: `${kwh} kWh on coal produces ${cf.toFixed(0)} kg CO₂/month, or ${(cf*12).toFixed(0)} kg/year — equivalent to ${noOfTress} trees needed just to absorb this. This is an unsustainable level.`,
                        action: "Conduct a home energy audit immediately. Contact your DISCOM for a free audit in most states."
                    });
                    recs.push({
                        priority: "high",
                        category: "Air Conditioning",
                        title: "Is Your AC Running Efficiently?",
                        message: `High electricity usage often points to an inefficient or overused AC. Set your AC to 24°C (saves 6% per degree above 20°C), use a timer, and clean filters monthly.`,
                        action: "Set your AC thermostat to 24°C starting today. Every degree saves ~6% electricity."
                    });
                }
            }

            if (electricity_source === "natural_gas") {
                if (kwh <= 175) {
                    recs.push({
                        priority: "low",
                        category: "Efficient Usage",
                        title: "Low Usage on Natural Gas — Good Position",
                        message: `${kwh} kWh on natural gas (0.4 kg CO₂/kWh) produces ${cf.toFixed(0)} kg CO₂/month. This is half of coal's impact. Transitioning to renewables would reduce this to near zero.`,
                        action: "Explore green energy tariffs offered by your electricity provider."
                    });
                } else if (kwh > 175 && kwh <= 275) {
                    recs.push({
                        priority: "medium",
                        category: "Energy Reduction",
                        title: "Moderate Natural Gas Electricity — Target 15% Reduction",
                        message: `At ${kwh} kWh/month, reducing by 15% (26 kWh) through behavioural changes would save ${(26 * 0.4).toFixed(1)} kg CO₂ and approximately ₹200–300 per month.`,
                        action: "Turn off all standby devices at the socket — they consume 5–10% of total home energy."
                    });
                } else {
                    recs.push({
                        priority: "high",
                        category: "High Usage",
                        title: "High Natural Gas Electricity — Switch and Reduce",
                        message: `${kwh} kWh/month is significantly above average Indian household usage (~100 kWh). On natural gas, this generates ${cf.toFixed(0)} kg CO₂/month. Both source and usage changes are needed.`,
                        action: "Install a smart meter and set daily alerts when you cross 70% of your monthly budget."
                    });
                }
            }

            if (electricity_source === "mix") {
                if (kwh <= 175) {
                    recs.push({
                        priority: "low",
                        category: "Mixed Grid Usage",
                        title: "Below-Average Usage on Mixed Grid — Stay Consistent",
                        message: `${kwh} kWh on a mixed grid (0.5 kg CO₂/kWh) produces ${cf.toFixed(0)} kg CO₂/month. You're doing well. The grid's renewable share will improve over time, further reducing your footprint.`,
                        action: "Continue your efficient habits and consider supplementing with rooftop solar panels."
                    });
                } else if (kwh > 175 && kwh <= 275) {
                    recs.push({
                        priority: "medium",
                        category: "Mixed Grid Usage",
                        title: "Above-Average Mixed Grid Usage",
                        message: `You're consuming ${kwh} kWh/month — above India's average. On a mixed grid, this produces ${cf.toFixed(0)} kg CO₂/month. A 10% reduction through simple habit changes would save ${(kwh*0.1*0.5).toFixed(1)} kg CO₂.`,
                        action: "Run your washing machine and dishwasher only with full loads."
                    });
                } else {
                    recs.push({
                        priority: "high",
                        category: "High Mixed Grid Usage",
                        title: "Very High Electricity Consumption — Act Now",
                        message: `${kwh} kWh/month on a mixed grid creates ${cf.toFixed(0)} kg CO₂/month. This is 2.5–3x the average Indian household. Identify your top energy consumers and replace or reduce them.`,
                        action: "Switch to a 5-star BEE-rated refrigerator and AC — these two appliances typically account for 60% of home energy."
                    });
                }
            }

            return recs;
        }
    },

    // ============================================================
    // 3. FOOD RECOMMENDATIONS
    // ============================================================
    food: {
        getRecommendations(data) {
            const {
                breakfastTotalCF, breakfastTotalCal,
                lunchTotalCF, lunchTotalCal,
                dinnerTotalCF, dinnerTotalCal,
                othersSnackCF, othersSnackCal,
                totalCF, totalCal,
                lunch_curry_type, dinner_curry_type,
                breakfast_type, lunch_type, dinner_type,
                dinner_upma_quantity, lunch_rice_quantity, dinner_rice_quantity
            } = data;

            const recs = [];
            const cf = parseFloat(totalCF || 0);
            const cal = parseFloat(totalCal || 0);
            const lCF = parseFloat(lunchTotalCF || 0);
            const dCF = parseFloat(dinnerTotalCF || 0);
            const bCF = parseFloat(breakfastTotalCF || 0);
            const sCF = parseFloat(othersSnackCF || 0);

            // ── Calorie balance ─────────────────────────────────────
            if (cal < 1600) {
                recs.push({
                    priority: "high",
                    category: "Nutrition",
                    title: "Daily Calorie Intake Is Too Low",
                    message: `At ${cal} kcal, you are significantly below the recommended 2000 kcal/day. Under-eating affects energy levels, immunity, and long-term health. Add nutrient-dense foods like lentils, nuts, dairy, and whole grains.`,
                    action: "Add one extra meal or a high-calorie snack like peanuts or boiled eggs to your daily diet."
                });
            } else if (cal > 2400) {
                recs.push({
                    priority: "medium",
                    category: "Nutrition",
                    title: "Calorie Intake Exceeds Recommended Levels",
                    message: `At ${cal} kcal, you're consuming more than the recommended 2000 kcal/day. Consistently high intake can lead to weight gain over time. Consider reducing portion sizes or swapping calorie-dense items.`,
                    action: "Replace one high-calorie dish with a fibre-rich alternative like a vegetable salad."
                });
            }

            // ── Breakfast ───────────────────────────────────────────
            if (bCF > 0) {
                if (bCF > 1.5) {
                    recs.push({
                        priority: "medium",
                        category: "Breakfast",
                        title: "High-Carbon Breakfast — Lighter Options Available",
                        message: `Your breakfast contributed ${bCF.toFixed(2)} kg CO₂. Parotta and fried items have higher footprints. Consider idli or dosa (fermented, plant-based) which have lower carbon and better nutritional profiles.`,
                        action: "Try 2 idli with sambar instead of parotta — saves ~0.12 kg CO₂ and 100 kcal."
                    });
                }
                if (parseFloat(breakfastTotalCal || 0) < 300) {
                    recs.push({
                        priority: "medium",
                        category: "Breakfast Nutrition",
                        title: "Light Breakfast — Boost It with Protein",
                        message: `Your breakfast was under 300 kcal. A protein-rich breakfast (dal, eggs, paneer, or milk) improves satiety and reduces overeating at lunch, which can lower your total daily carbon footprint.`,
                        action: "Add a glass of milk or a small bowl of curd to your breakfast."
                    });
                }
            }

            // ── Lunch ───────────────────────────────────────────────
            if (lCF > 0) {
                if (lunch_curry_type && lunch_curry_type.includes && lunch_curry_type.includes("non_veg")) {
                    recs.push({
                        priority: "high",
                        category: "Lunch — Meat Consumption",
                        title: "Non-Veg Lunch Has High Carbon Footprint",
                        message: `Non-vegetarian curries (chicken, mutton, fish) produce 3–10x more CO₂ than equivalent vegetable curries. Your lunch contributed ${lCF.toFixed(2)} kg CO₂. Even one meatless lunch a week saves ~15 kg CO₂/month.`,
                        action: "Try 'Meatless Monday' — replace one non-veg meal per week with a protein-rich veg alternative like chana masala or rajma."
                    });
                    if (lunch_curry_type === "non_veg" && (data.lunch_non_veg_curry === "mutton_curry" || data.lunch_non_veg_curry === "lamb_curry")) {
                        recs.push({
                            priority: "high",
                            category: "High-Impact Meat",
                            title: "Mutton/Lamb Has the Highest Food Carbon Footprint",
                            message: `Mutton and lamb emit up to 2.0 kg CO₂e/100g — among the highest of any food. Replacing mutton with chicken curry saves ~1.3 kg CO₂ per meal. Replacing with fish saves ~1.6 kg CO₂.`,
                            action: "Swap one mutton meal per week with fish or chicken — significant impact, minimal taste sacrifice."
                        });
                    }
                }
                if (lunch_rice_quantity === "large") {
                    recs.push({
                        priority: "medium",
                        category: "Lunch Portion",
                        title: "Large Rice Portion Increases Calorie and Carbon Load",
                        message: `A large serving of rice is ~975 kcal and 2.025 kg CO₂. Consider a medium serving combined with higher-protein curry to feel satisfied with less carbohydrate.`,
                        action: "Try a medium rice serving with extra sambar or dal to balance nutrition."
                    });
                }
            }

            // ── Dinner ──────────────────────────────────────────────
            if (dCF > 0) {
                if (dinner_curry_type && dinner_curry_type.includes && dinner_curry_type.includes("non_veg")) {
                    recs.push({
                        priority: "high",
                        category: "Dinner — Meat Consumption",
                        title: "Non-Veg Dinner Affects Both Carbon and Sleep Quality",
                        message: `Non-veg dinner contributes ${dCF.toFixed(2)} kg CO₂ and heavy protein before sleep can disrupt digestion. Consider keeping non-veg for lunch when you have time to metabolise it. A vegetable + dal dinner is lighter and lower carbon.`,
                        action: "Try a vegetable curry dinner 3 nights a week and observe the difference in sleep quality."
                    });
                }
                if (parseFloat(dinnerTotalCal || 0) > 800) {
                    recs.push({
                        priority: "high",
                        category: "Dinner Portions",
                        title: "Heavy Dinner — Reduce Portions After Sunset",
                        message: `Your dinner exceeded 800 kcal. Eating heavy meals close to bedtime increases fat storage and disrupts sleep. Aim for a lighter dinner and make lunch your largest meal.`,
                        action: "Follow the traditional Indian wisdom: 'breakfast like a king, lunch like a prince, dinner like a pauper.'"
                    });
                }
                if (dinner_rice_quantity === "large") {
                    recs.push({
                        priority: "medium",
                        category: "Dinner",
                        title: "Large Dinner Rice — Switch to Lighter Options",
                        message: `A large rice dinner is 975 kcal and 2.025 kg CO₂. Consider substituting with dosa, idli, or upma at night — lighter, lower-calorie, and similar or lower carbon footprint.`,
                        action: "Try 2 dosas with sambar for dinner instead of large rice — saves ~1 kg CO₂ and ~700 kcal."
                    });
                }
            }

            // ── Snacks/Others ───────────────────────────────────────
            if (sCF > 0) {
                if (sCF > 1.0) {
                    recs.push({
                        priority: "medium",
                        category: "Snacks",
                        title: "Snack Choices Are Adding Significant Carbon",
                        message: `Your snacks contributed ${sCF.toFixed(2)} kg CO₂. Chocolates and processed snacks have high footprints. Fresh fruits or homemade chikki can satisfy cravings with far less environmental impact.`,
                        action: "Replace processed snacks with seasonal local fruits — they typically have 5–10x lower carbon footprint."
                    });
                }
            }

            // ── Total CF summary ────────────────────────────────────
            if (cf > 7) {
                recs.push({
                    priority: "high",
                    category: "Overall Diet",
                    title: "Daily Food Footprint Is High — Systemic Change Needed",
                    message: `Your total food footprint of ${cf.toFixed(2)} kg CO₂/day would produce over ${(cf*365).toFixed(0)} kg CO₂/year from food alone. The single biggest lever: reduce meat frequency. Even 2 vegetarian days per week cuts yearly food emissions by ~25%.`,
                    action: "Commit to 2 fully plant-based days per week. Plan these meals in advance to avoid impulse non-veg choices."
                });
            } else if (cf < 3) {
                recs.push({
                    priority: "low",
                    category: "Excellent Diet",
                    title: "Low-Carbon Diet — You're a Food Sustainability Leader",
                    message: `Your daily food footprint of ${cf.toFixed(2)} kg CO₂ is well below the global average of 5–7 kg. Your predominantly plant-based diet is one of the most powerful climate actions an individual can take.`,
                    action: "Share your plant-based food choices with friends and family to inspire them."
                });
            }

            return recs;
        }
    },

    // ============================================================
    // 4. WATER RECOMMENDATIONS
    // ============================================================
    water: {
        getRecommendations(data) {
            const {
                drinkingWaterConsumption, drinking_water_source,
                cookingWaterConsumption, meals_count,
                bathingWaterConsumption, bath_count, bathing_water_source,
                washroomWaterConsumption, washroom_count,
                laundaryWaterConsumption, outfits_count,
                totalWaterCFPerDay, totalWaterCFPerYear
            } = data;

            const recs = [];
            const drink = parseFloat(drinkingWaterConsumption || 0);
            const bath = parseFloat(bath_count || 0);
            const wc = parseInt(washroom_count || 0);
            const outfits = parseInt(outfits_count || 0);
            const total = drink + parseFloat(cookingWaterConsumption || 0) + parseFloat(bathingWaterConsumption || 0) + parseFloat(washroomWaterConsumption || 0) + parseFloat(laundaryWaterConsumption || 0);

            // ── Drinking water ──────────────────────────────────────
            if (drink < 2.5) {
                recs.push({
                    priority: "high",
                    category: "Hydration Health",
                    title: "You're Under-Hydrated — Serious Health Risk",
                    message: `At ${drink.toFixed(2)} L/day, you're below the recommended 2.5 L minimum. Chronic dehydration causes kidney stones, UTIs, fatigue, and reduced cognitive performance. This is a health priority.`,
                    action: "Set hourly phone alarms to drink a glass of water. Use a marked 1L bottle to track intake visually."
                });
            } else if (drink > 4.0) {
                recs.push({
                    priority: "medium",
                    category: "Hydration",
                    title: "Very High Water Intake — Check for Hyponatremia Risk",
                    message: `At ${drink.toFixed(2)} L/day, you exceed 4L which can dilute sodium levels (hyponatremia) in some individuals, especially without electrolyte replenishment during exercise.`,
                    action: "Consult your doctor if you're consuming over 4L daily without intense physical activity."
                });
            }

            // ── Drinking water source ───────────────────────────────
            if (drinking_water_source === "electronic_water_filter") {
                recs.push({
                    priority: "medium",
                    category: "Water Source",
                    title: "Electronic Filter Uses Electricity — Consider Alternatives",
                    message: `Electronic (RO) water filters use electricity and also waste 2–3 litres for every 1 litre purified. A gravity-based filter (Tata Swach, Pureit Classic) has zero electricity use and near-zero carbon for equally safe water in most municipal areas.`,
                    action: "Check your municipal water quality report. If TDS < 500, a gravity filter may suffice."
                });
            } else if (drinking_water_source === "boiling_water") {
                recs.push({
                    priority: "medium",
                    category: "Water Source",
                    title: "Boiling Uses Fuel — Consider a Gravity Filter",
                    message: `Boiling requires LPG or electricity for every batch, adding cumulative carbon. A one-time gravity filter investment of ₹1000–2000 eliminates ongoing boiling energy with equivalent or better pathogen removal.`,
                    action: "Purchase a gravity-based water filter — it pays back in LPG savings within 6 months."
                });
            } else if (drinking_water_source === "municipal_tap_water") {
                recs.push({
                    priority: "low",
                    category: "Water Source",
                    title: "Tap Water Is Efficient — Verify Local Quality",
                    message: `Municipal tap water has the lowest carbon footprint of any treated water source. Ensure your area's TDS and bacterial quality is safe by checking your municipal report annually.`,
                    action: "Download your city's annual water quality report from the municipal website."
                });
            } else if (drinking_water_source === "manual_water_filter") {
                recs.push({
                    priority: "low",
                    category: "Excellent Water Source",
                    title: "Manual Filter — Optimal Balance of Safety and Low Carbon",
                    message: `Manual (gravity) filters have the lowest carbon footprint for treated drinking water while effectively removing bacteria and turbidity. Keep the filter clean and replace candles as recommended.`,
                    action: "Clean your filter candle every 2 weeks to maintain efficiency."
                });
            }

            // ── Bathing ─────────────────────────────────────────────
            if (bath >= 3) {
                recs.push({
                    priority: "high",
                    category: "Bathing Frequency",
                    title: "3 Baths a Day Is Excessive",
                    message: `3 baths/day uses ${(25 * 3).toFixed(0)} L of water — far above what's necessary. Frequent bathing also strips skin of natural oils. 1–2 baths per day is optimal for most Indian climates.`,
                    action: "Reduce to 2 baths daily. Use a damp towel for quick refreshing instead of a full bath."
                });
            } else if (bath === 2) {
                recs.push({
                    priority: "low",
                    category: "Bathing",
                    title: "Two Baths Daily — Efficient with Low-Flow Shower",
                    message: `2 baths/day is common in India's climate. Use a bucket bath (~15L) instead of a shower (~60L) to reduce water consumption significantly while maintaining cleanliness.`,
                    action: "Switch from shower to bucket bath for at least one of your daily baths."
                });
            }

            if (bathing_water_source === "desalinated_water") {
                recs.push({
                    priority: "high",
                    category: "Water Source",
                    title: "Desalinated Water Has High Carbon Intensity",
                    message: `Desalination is 5–8x more energy-intensive than groundwater pumping. Your bathing and hygiene use of desalinated water significantly raises your carbon footprint. Rainwater harvesting can offset grey water needs.`,
                    action: "Install a rooftop rainwater harvesting tank — eligible for government subsidies in many coastal states."
                });
            } else if (bathing_water_source === "ground_water") {
                recs.push({
                    priority: "medium",
                    category: "Water Source",
                    title: "Groundwater Depletion Is a Long-Term Risk",
                    message: `Groundwater has moderate carbon footprint from pumping, but over-extraction depletes aquifers that take decades to recharge. Consider rainwater harvesting to supplement groundwater reliance.`,
                    action: "Check your area's groundwater level trends using CGWB's portal and consider a rainwater sump."
                });
            }

            // ── Washroom ────────────────────────────────────────────
            if (wc > 7) {
                recs.push({
                    priority: "medium",
                    category: "Toilet Water Use",
                    title: "High Flush Frequency — Install a Dual-Flush System",
                    message: `${wc} flushes at 7L each uses ${wc * 7}L/day. A dual-flush toilet (3L/6L options) can reduce this by 40–50%. The 'if it's yellow, let it mellow' practice during private use saves 2–3 flushes daily.`,
                    action: "Install a dual-flush conversion kit on your existing toilet — costs ₹800–1500."
                });
            }

            // ── Laundry ─────────────────────────────────────────────
            if (outfits >= 3) {
                recs.push({
                    priority: "high",
                    category: "Laundry",
                    title: "Changing 3+ Outfits Daily Wastes Significant Water",
                    message: `${outfits} outfit changes/day means ${outfits * 8}L of laundry water daily. Most clothing worn indoors for short periods doesn't need washing after a single use. Re-wearing reduces both water and detergent impact.`,
                    action: "Limit outfit changes to 1–2 per day. Use a fabric refresher spray for lightly worn items."
                });
            } else if (outfits === 2) {
                recs.push({
                    priority: "low",
                    category: "Laundry",
                    title: "2 Outfits Daily — Optimise Washing Cycles",
                    message: `Washing 2 outfits daily adds up to significant water use. Consolidate washing into full machine loads 2–3 times a week rather than daily small washes to reduce water and energy per kg of clothing.`,
                    action: "Batch your laundry: wash only with a full machine load, maximum 3 times per week."
                });
            }

            // ── Total water use ─────────────────────────────────────
            if (total > 200) {
                recs.push({
                    priority: "high",
                    category: "Total Water Use",
                    title: "Above-Average Total Water Consumption",
                    message: `Your total water use of ${total.toFixed(0)} L/day exceeds the recommended 150L. India faces severe water stress, with ${Math.round(total * 365 / 1000)} kL per year for just one person. Small reductions compound significantly.`,
                    action: "Set a 30-day challenge: reduce daily water use by 20L. Start with shorter baths and full laundry loads."
                });
            } else if (total < 100) {
                recs.push({
                    priority: "low",
                    category: "Water Conservation",
                    title: "Below-Average Water Use — Excellent Conservation",
                    message: `Using only ${total.toFixed(0)} L/day puts you among the most water-efficient households. Ensure you're not compromising hygiene or hydration in achieving this low number.`,
                    action: "Document your water-saving practices and share them with your building's residents' association."
                });
            }

            return recs;
        }
    },

    // ============================================================
    // 5. ELECTRONICS RECOMMENDATIONS
    // ============================================================
    electronics: {
        getRecommendations(data) {
            const {
                device_type, device_country, usage_duration,
                electricity_source, totalCarbonFootprint,
                transportationCarbonFootprint, usageCarbonFootprint,
                television_size, device_weight
            } = data;

            const recs = [];
            const cf = parseFloat(totalCarbonFootprint || 0);
            const usageCF = parseFloat(usageCarbonFootprint || 0);
            const transportCF = parseFloat(transportationCarbonFootprint || 0);
            const hours = parseFloat(usage_duration || 0);

            // ── Device-specific recommendations ─────────────────────
            if (device_type === "mobile") {
                if (hours > 6) {
                    recs.push({
                        priority: "high",
                        category: "Screen Time & Health",
                        title: "Excessive Mobile Screen Time — Digital Wellbeing Risk",
                        message: `${hours} hours/day on mobile is significantly above healthy limits. Research links excessive smartphone use to anxiety, disrupted sleep, reduced attention span, and eye strain. WHO recommends adults limit recreational screen time to 2–3 hours.`,
                        action: "Enable 'Digital Wellbeing' or 'Screen Time' limits on your phone for social media apps."
                    });
                }
                if (electricity_source === "coal" && hours > 3) {
                    recs.push({
                        priority: "medium",
                        category: "Charging",
                        title: "Charge Your Phone Smarter",
                        message: `Charging on coal electricity for ${hours} hours of daily use adds up. Avoid overnight charging (wastes energy at 100%), use low-power mode, and charge only to 80% for daily use to extend battery lifespan.`,
                        action: "Set a charging schedule: charge from 20% to 80%. Never leave plugged in overnight."
                    });
                }
                recs.push({
                    priority: "medium",
                    category: "Device Longevity",
                    title: "Extend Your Phone's Life to 5+ Years",
                    message: `The manufacturing phase of a smartphone accounts for 70–80% of its lifetime carbon footprint. Using your phone for 5 years instead of 3 effectively halves its annual carbon cost.`,
                    action: "Use a protective case, avoid fast-charging when not necessary, and replace battery at year 3–4 instead of buying a new phone."
                });
                if (device_country !== "india") {
                    recs.push({
                        priority: "low",
                        category: "Supply Chain",
                        title: "Imported Phone — Buy Local Next Time",
                        message: `Your phone travelled thousands of km from ${device_country}, adding transportation emissions. India now manufactures flagship phones from Samsung, Apple (iPhone 14+), and all major Indian brands locally.`,
                        action: "For your next purchase, check if a 'Made in India' version is available — often sold at the same price."
                    });
                }
            }

            if (device_type === "laptop") {
                if (hours > 8) {
                    recs.push({
                        priority: "high",
                        category: "Usage & Health",
                        title: "Long Daily Laptop Use — Ergonomics and Energy Matter",
                        message: `${hours} hours/day at a laptop risks RSI, eye strain, and poor posture. Additionally, high usage on coal electricity significantly increases your carbon footprint.`,
                        action: "Follow the 20-20-20 rule: every 20 minutes, look 20 feet away for 20 seconds. Set posture reminders."
                    });
                }
                if (electricity_source === "coal") {
                    recs.push({
                        priority: "medium",
                        category: "Power Management",
                        title: "Enable All Power-Saving Features on Your Laptop",
                        message: `On coal electricity, every kWh matters. Setting your laptop to 'Power Saver' mode reduces consumption by 15–25%. Dimming the screen by 50% saves another 20–30% of display energy.`,
                        action: "Set battery plan to 'Power Saver' and reduce screen brightness to 40–50% — only increase when needed."
                    });
                }
                recs.push({
                    priority: "medium",
                    category: "Device Longevity",
                    title: "Laptops Last 6–8 Years With Proper Care",
                    message: `Manufacturing a laptop emits ~10 kg CO₂. Extending its life from 5 to 8 years reduces annualised manufacturing emissions by 37%. Keep it clean, replace thermal paste at year 3–4, and upgrade RAM/SSD rather than replacing the device.`,
                    action: "At year 3-4, consult a technician about a RAM upgrade or SSD replacement instead of buying new."
                });
            }

            if (device_type === "television") {
                const size = television_size;
                if (size === "seventyfive" || size === "sixtyfive") {
                    recs.push({
                        priority: "high",
                        category: "Screen Size Impact",
                        title: "Large TV Has High Energy and Manufacturing Footprint",
                        message: `A 65–75 inch TV uses 135–175 watts, 3–5x more than a 43-inch screen. Its manufacturing also emits 135–182 kg CO₂. If shared by a family, this is manageable — but a single person with a 65"+ TV has a disproportionately high footprint.`,
                        action: "Enable 'Eco Mode' on your TV settings and set auto-off after 4 hours of inactivity."
                    });
                }
                if (hours > 4) {
                    recs.push({
                        priority: "medium",
                        category: "Screen Time",
                        title: "High TV Viewing Hours",
                        message: `Watching ${hours} hours of TV daily accounts for a significant share of home electricity. Set a daily viewing limit and use sleep timers to avoid TVs running unattended.`,
                        action: "Set a sleep timer for 1 hour on your TV remote — prevents it running while you sleep or leave the room."
                    });
                }
            }

            if (device_type === "air_conditioner") {
                if (hours > 8) {
                    recs.push({
                        priority: "high",
                        category: "AC Usage",
                        title: "Very High AC Usage — Highest Energy Drain in Your Home",
                        message: `Running AC for ${hours} hours/day at 2.25 kW means ${(hours * 2.25).toFixed(1)} kWh daily. On coal electricity, this alone generates ${(hours * 2.25 * 0.8).toFixed(1)} kg CO₂/day. This is the single largest lever in your home.`,
                        action: "Set AC to 24°C (not 18–20°C), use ceiling fans simultaneously to distribute cool air, and clean filters monthly."
                    });
                }
                if (electricity_source === "coal") {
                    recs.push({
                        priority: "high",
                        category: "AC + Coal = Maximum Impact",
                        title: "AC on Coal Power — The Biggest Action You Can Take",
                        message: `AC + coal is the most carbon-intensive combination in household use. Even a 5-star rated AC on coal at ${hours} hrs/day creates significant emissions. Installing 2–3 kW of rooftop solar specifically to power your AC during peak afternoon hours can eliminate most of this.`,
                        action: "Get a solar sizing quote specifically to offset your AC load — usually 2–3 panels are sufficient."
                    });
                }
                recs.push({
                    priority: "medium",
                    category: "AC Maintenance",
                    title: "Clean AC Filter = 5–15% Less Electricity",
                    message: `A clogged AC filter forces the compressor to work harder, using 5–15% more electricity. In summer (high usage months), clean the filter every 2 weeks.`,
                    action: "Clean your AC filter this weekend. It takes 10 minutes and saves meaningful electricity."
                });
            }

            if (device_type === "refrigerator") {
                recs.push({
                    priority: "medium",
                    category: "Refrigerator Efficiency",
                    title: "Fridge Temperature and Placement Matter",
                    message: `Your refrigerator runs 24/7. Keep temperature at 3–5°C (not colder), ensure a 10 cm gap around it for ventilation, and avoid placing it next to a heat source. Each of these improves efficiency by 5–10%.`,
                    action: "Check your fridge temperature with a thermometer — most people set it 3–5°C colder than needed."
                });
                if (electricity_source === "coal") {
                    recs.push({
                        priority: "high",
                        category: "Always-On Appliance",
                        title: "Old Refrigerators on Coal Power Are Major Carbon Sources",
                        message: `If your refrigerator is over 10 years old, it likely uses 2–3x more electricity than a current 5-star model. Upgrading to a 5-star BEE-rated refrigerator can save 200–400 kWh/year.`,
                        action: "Check the BEE star rating on your fridge. If it's 1–2 stars or over 10 years old, calculate the ROI on upgrading."
                    });
                }
            }

            if (device_type === "washing_machine") {
                if (hours > 1) {
                    recs.push({
                        priority: "medium",
                        category: "Washing Machine",
                        title: "Run Full Loads Only — Never Half Loads",
                        message: `A washing machine uses nearly the same energy whether half or fully loaded. Running full loads only (instead of daily small washes) can cut electricity and water use by 30–50%.`,
                        action: "Batch your laundry: set 2–3 specific days per week for washing, always with full loads."
                    });
                }
                recs.push({
                    priority: "medium",
                    category: "Cold Wash",
                    title: "Cold Water Washing Saves 90% of Washing Energy",
                    message: `Heating water accounts for 90% of a washing machine's electricity use. Modern detergents work equally well in cold water. Switching to cold wash is the single most impactful change for this appliance.`,
                    action: "Switch your washing machine to the 'Cold' or '30°C' cycle for all regular loads."
                });
            }

            if (device_type === "watch") {
                recs.push({
                    priority: "low",
                    category: "Smartwatch",
                    title: "Extend Your Smartwatch Life to Minimise Impact",
                    message: `Smartwatch manufacturing emits ~0.7 kg CO₂ in materials alone. The fashion-driven upgrade cycle for smartwatches is environmentally unjustified — functional watches can last 5–7 years with screen protection and battery replacement.`,
                    action: "Replace only the strap and battery at year 2–3 rather than upgrading to a new device."
                });
            }

            // ── Country-based transport recommendation ───────────────
            if (device_country !== "india" && transportCF > 5) {
                recs.push({
                    priority: "medium",
                    category: "Supply Chain",
                    title: "Choose Locally Manufactured Electronics When Possible",
                    message: `Your device travelled from ${device_country} to India, emitting ${transportCF.toFixed(2)} kg CO₂ in transit. India's electronics manufacturing (especially mobile and AC) is growing under PLI schemes — local alternatives reduce supply chain emissions significantly.`,
                    action: "For future purchases, filter by 'Made in India' on e-commerce platforms."
                });
            }

            // ── Electricity source recommendations ───────────────────
            if (electricity_source === "coal" && usageCF > 50) {
                recs.push({
                    priority: "high",
                    category: "Energy Source",
                    title: "Coal Power Is Multiplying Your Device's Lifetime Footprint",
                    message: `Your device's usage phase emits ${usageCF.toFixed(0)} kg CO₂ over its lifetime — all from coal electricity. Switching to renewable energy would reduce this usage footprint by up to 100%.`,
                    action: "Contact your DISCOM about a green energy tariff or explore rooftop solar for your home."
                });
            }

            return recs;
        }
    },

    // ============================================================
    // 6. FASHION RECOMMENDATIONS
    // ============================================================
    fashion: {
        getRecommendations(data) {
            const {
                gender, men_garment, women_garment,
                material, size, garment_country,
                wash_count, washing_type,
                materialCarbonFootprint, manufacturingCarbonFootprint,
                transportationCarbonFootprint, usageCarbonFootprint,
                eolCarbonFootprint, totalCarbonFootprint
            } = data;

            const recs = [];
            const garment = gender === "men" ? men_garment : women_garment;
            const cf = parseFloat(totalCarbonFootprint || 0);
            const washCF = parseFloat(usageCarbonFootprint || 0);
            const matCF = parseFloat(materialCarbonFootprint || 0);
            const washes = parseInt(wash_count || 0);

            // ── Material recommendations ─────────────────────────────
            if (material === "leather") {
                recs.push({
                    priority: "high",
                    category: "Material Impact",
                    title: "Leather Has the Highest Carbon Footprint of Any Fabric",
                    message: `Leather emits 75 kg CO₂e/kg — from livestock methane, tannery chemicals, and water pollution. Your garment's material phase alone generated ${matCF.toFixed(1)} kg CO₂e. Plant-based leather (PU, mushroom leather, Piñatex) offers similar aesthetics with 80–90% lower footprint.`,
                    action: "For your next leather purchase, explore Vegan leather alternatives available on Myntra and Flipkart."
                });
            } else if (material === "silk") {
                recs.push({
                    priority: "high",
                    category: "Material Impact",
                    title: "Silk Is Resource-Intensive — Consider Ahimsa Silk",
                    message: `Conventional silk involves silkworm killing and emits ~55 kg CO₂e/kg. 'Ahimsa silk' (peace silk) lets moths emerge before harvesting and is produced sustainably in several Indian states (Karnataka, Assam).`,
                    action: "Look for Ahimsa Silk certifications from Indian weavers on Craftsvilla or GoCoop."
                });
            } else if (material === "polyester") {
                recs.push({
                    priority: "high",
                    category: "Material Impact",
                    title: "Polyester Sheds Microplastics — A Hidden Pollution Source",
                    message: `Every wash of polyester garments releases ~700,000 microplastic fibres into waterways. With ${washes} washes/month, this adds up significantly. A washing bag (like Guppyfriend) captures 99% of these fibres.`,
                    action: "Buy a Guppyfriend washing bag (₹1500–2000) to prevent microplastic pollution from your polyester clothes."
                });
            } else if (material === "nylon") {
                recs.push({
                    priority: "high",
                    category: "Material Impact",
                    title: "Nylon Has High Carbon and Microplastic Concerns",
                    message: `Nylon emits 20 kg CO₂e/kg in production and also sheds microplastics during washing. It's derived from petroleum. Consider ECONYL (recycled nylon) for future purchases — same performance, 80% lower carbon.`,
                    action: "When next buying nylon activewear, search specifically for 'recycled nylon' or 'ECONYL' options."
                });
            } else if (material === "acrylic") {
                recs.push({
                    priority: "high",
                    category: "Material Impact",
                    title: "Acrylic Is the Worst Microplastic Offender",
                    message: `Acrylic fibres shed 4–5x more microplastics than polyester per wash. At ${washes} washes/month, this is significant ocean pollution. Acrylic also emits 21.1 kg CO₂e/kg. Natural wool is a more sustainable alternative for warm garments.`,
                    action: "Replace acrylic sweaters with cotton or wool alternatives. Use a microplastic-catching laundry bag in the interim."
                });
            } else if (material === "cotton") {
                recs.push({
                    priority: "medium",
                    category: "Material Impact",
                    title: "Cotton Is Natural But Water-Intensive",
                    message: `Conventional cotton uses 10,000–20,000 litres of water per kg of fibre. Your garment generated ${matCF.toFixed(1)} kg CO₂e in materials. Organic cotton uses 91% less water. Look for GOTS-certified organic cotton for future buys.`,
                    action: "Search for 'GOTS certified cotton' or 'organic cotton' on sustainable fashion platforms like No Nasties India."
                });
            } else if (material === "denim") {
                recs.push({
                    priority: "medium",
                    category: "Material Impact",
                    title: "Denim Production Is Water and Chemical Intensive",
                    message: `One pair of jeans requires ~7,000 litres of water and toxic dyes. Your denim garment emitted ${matCF.toFixed(1)} kg CO₂e in materials. Brands using 'waterless dyeing' or 'recycled denim' significantly reduce this impact.`,
                    action: "For next denim purchase, look for brands certified by the Better Cotton Initiative (BCI) or using dry denim processing."
                });
            } else if (material === "linen") {
                recs.push({
                    priority: "low",
                    category: "Material Impact",
                    title: "Linen Is One of the Most Sustainable Fabrics",
                    message: `Linen (flax) uses minimal water and pesticides, emitting only 3 kg CO₂e/kg — among the lowest of any fabric. Your material footprint of ${matCF.toFixed(1)} kg CO₂e reflects good fabric choices.`,
                    action: "Continue choosing linen for warm-weather garments and encourage others to make the switch."
                });
            } else if (material === "wool") {
                recs.push({
                    priority: "medium",
                    category: "Material Impact",
                    title: "Wool Is Natural But Has Animal Agriculture Footprint",
                    message: `Wool emits 25 kg CO₂e/kg primarily from sheep methane and land use. It is biodegradable and durable, making it a better choice than synthetic fibres for long-lasting garments. Your material footprint was ${matCF.toFixed(1)} kg CO₂e.`,
                    action: "Buy wool garments from RWS (Responsible Wool Standard) certified brands and commit to keeping them 7+ years."
                });
            }

            // ── Washing recommendations ─────────────────────────────
            if (washing_type === "washing_machine") {
                if (washes > 8) {
                    recs.push({
                        priority: "high",
                        category: "Washing Frequency",
                        title: "Over-Washing Is Harming Your Garment and the Planet",
                        message: `${washes} machine washes/month for one garment is excessive. Frequent washing accelerates fibre degradation, fades colour, and generates ${washCF.toFixed(1)} kg CO₂e over the garment's life. Most garments need washing far less often than we think.`,
                        action: "Spot-clean minor stains, air garments after wearing, and only machine wash when visibly soiled or after heavy activity."
                    });
                } else if (washes > 4) {
                    recs.push({
                        priority: "medium",
                        category: "Washing",
                        title: "Reduce Machine Washing Frequency",
                        message: `${washes} machine washes/month is above average for most garments. Try to extend time between washes — a jeans can be worn 5–7 times, a shirt 2–3 times, before washing.`,
                        action: "Hang-air your garments overnight after wearing — most 'wash triggers' are actually just odour, which airing resolves."
                    });
                }
                recs.push({
                    priority: "medium",
                    category: "Cold Wash",
                    title: "Switch to Cold Water Washing — Saves 90% of Wash Energy",
                    message: `Hot water heating accounts for 90% of machine wash energy. Your wash footprint of ${washCF.toFixed(1)} kg CO₂e over the garment's lifetime could be cut by up to 90% by simply using cold water.`,
                    action: "Set your washing machine to the cold water cycle for all clothing. Modern detergents work equally well."
                });
            }

            if (washing_type === "hand_washed") {
                recs.push({
                    priority: "low",
                    category: "Washing Method",
                    title: "Hand Washing Is More Energy-Efficient Than Machine Washing",
                    message: `Hand washing your ${garment} avoids washing machine energy use. Your wash footprint is ${washCF.toFixed(1)} kg CO₂e over the garment's lifetime — lower than machine washing. Continue this for delicate and lightly-soiled items.`,
                    action: "Reserve machine washing for heavily soiled items or full laundry loads; hand wash for everything else."
                });
                if (washes > 10) {
                    recs.push({
                        priority: "medium",
                        category: "Washing Frequency",
                        title: "Even Hand Washing Can Be Reduced",
                        message: `${washes} hand washes/month still uses water and detergent. Most garments benefit from less frequent washing — especially wool, silk, and structured items like jackets.`,
                        action: "Try airing your garment for 24 hours after each wear before deciding whether to wash."
                    });
                }
            }

            // ── Country of manufacture ───────────────────────────────
            if (garment_country === "bangladesh" || garment_country === "vietnam") {
                recs.push({
                    priority: "medium",
                    category: "Supply Chain",
                    title: "Fast Fashion Supply Chain — Consider Conscious Choices",
                    message: `${garment_country === "bangladesh" ? "Bangladesh" : "Vietnam"} is a major fast fashion hub with documented labour and environmental concerns. Garments from these regions are often produced at unsustainable pace. Looking for GOTS/OEKO-TEX certified or 'slow fashion' alternatives ensures better standards.`,
                    action: "For your next purchase, look for brands with Fair Trade or GOTS certification — often available at similar price points."
                });
            } else if (garment_country === "india") {
                recs.push({
                    priority: "low",
                    category: "Supply Chain",
                    title: "Made in India — Shorter Supply Chain, Lower Transport Footprint",
                    message: `Your garment was made in India, dramatically reducing transportation emissions compared to imports. Supporting Indian handloom and certified textile clusters further reduces supply chain impact.`,
                    action: "Explore Indian Handloom Mark certified products for your next purchase — supports artisans and ensures quality."
                });
            } else if (garment_country === "italy") {
                recs.push({
                    priority: "medium",
                    category: "Supply Chain",
                    title: "Italian Garments Travel Far — High Transport Footprint",
                    message: `Your garment from Italy travelled ~6,500 km by sea to India, contributing ${parseFloat(transportationCarbonFootprint || 0).toFixed(1)} kg CO₂e in transport. Italian fashion has strong quality standards but a significant geographic footprint for Indian consumers.`,
                    action: "For luxury fashion, prioritise Indian artisanal alternatives like Fabindia, Anokhi, or independent designers."
                });
            }

            // ── Garment-specific recommendations ────────────────────
            if (garment === "suit") {
                recs.push({
                    priority: "medium",
                    category: "Garment Care",
                    title: "Suits Last Decades With Proper Care — Never Over-Wash",
                    message: `A quality suit's biggest environmental win is longevity. Dry clean only when truly necessary (2–3x/year), use a clothes brush for daily maintenance, and store properly on a wide hanger. A well-cared-for suit can last 15–20 years.`,
                    action: "Invest in a quality clothes brush (₹500–1500). Daily brushing maintains freshness and massively reduces dry cleaning frequency."
                });
            }

            if (garment === "saree" || garment === "salwar_kameez" || garment === "traditional_attire") {
                recs.push({
                    priority: "low",
                    category: "Traditional Garments",
                    title: "Traditional Indian Wear Supports Artisan Communities",
                    message: `Indian traditional garments — particularly handloom sarees and artisan-made salwar kameez — often have lower industrial footprints and support rural craft economies. Prioritise handloom over power-loom equivalents.`,
                    action: "Look for the 'Handloom Mark' or 'India Handloom' branding on traditional textiles to ensure authentic handmade origins."
                });
            }

            if (garment === "t_shirt" || garment === "shirt") {
                recs.push({
                    priority: "medium",
                    category: "Fast Fashion",
                    title: "T-Shirts Are the Most Over-Purchased Garment",
                    message: `The average person buys 4–6 t-shirts/year but wears each fewer than 10 times before discarding. Buying fewer, higher-quality t-shirts and wearing them 30+ times dramatically reduces per-use carbon impact.`,
                    action: "For your next t-shirt, choose an organic cotton option from a slow fashion brand and commit to wearing it at least 50 times."
                });
            }

            // ── Total CF ────────────────────────────────────────────
            if (cf > 30) {
                recs.push({
                    priority: "high",
                    category: "Overall Fashion Footprint",
                    title: "High Lifetime Garment Footprint — Extend Its Life",
                    message: `This garment will produce ${cf.toFixed(1)} kg CO₂e over its lifetime. The most powerful way to reduce this is to wear it longer — using it for 5 years instead of 2 effectively halves the annualised footprint.`,
                    action: "Repair this garment when damaged rather than replacing. Learn basic mending skills or find a local tailor who offers repair services."
                });
            } else if (cf < 10) {
                recs.push({
                    priority: "low",
                    category: "Low-Impact Garment",
                    title: "Low Lifetime Footprint — Maximise It With Long Use",
                    message: `This garment has a relatively low lifetime footprint of ${cf.toFixed(1)} kg CO₂e. Wearing it for 5+ years and eventually donating or recycling it rather than landfilling will make its overall impact minimal.`,
                    action: "When you eventually retire this garment, donate it to a clothes bank or textiles recycler rather than throwing it away."
                });
            }

            return recs;
        }
    },

    // ============================================================
    // MASTER FUNCTION — call this from your routes
    // ============================================================
    /**
     * Returns all recommendations for a given activity.
     * @param {string} activity - "travel" | "electricity" | "food" | "water" | "electronics" | "fashion"
     * @param {object} data     - The data object passed to res.render() in each route
     * @returns {Array}         - Array of recommendation objects
     */
    getRecommendations(activity, data) {
        try {
            if (!this[activity]) {
                console.warn(`RecommendationEngine: unknown activity "${activity}"`);
                return [];
            }
            return this[activity].getRecommendations(data);
        } catch (err) {
            console.error(`RecommendationEngine error for ${activity}:`, err);
            return [];
        }
    }
};

export default RecommendationEngine;
