const DailyLog = require("../models/DailyLog");
const User = require("../models/User");
const { fetchOuraData } = require("./oura");
//make the arr of the symptoms 
//
const SYMP = [
    //============= BODY ===============
    { name: "Cramps", category: "body" },
    { name: "Headache", category: "body" },
    { name: "Tender Breasts", category: "body" },
    { name: "Acne", category: "body" },
    // ============ MOOD ================ 
    { name: "Anxious", category: "mood" },
    { name: "Sad", category: "mood" },
    { name: "Calm", category: "mood" },
    { name: "Happy", category: "mood" },
    // ============= DIGESTION ===========
    { name: "Bloating", category: "digestion" },
    { name: "Cravings", category: "digestion" },
    { name: "Nausea", category: "digestion" },
];

//things that we need to add:
//get daily log
module.exports = {
    getDailyLog: async (req, res) => {
        try {
            //Get selected date from calendar
            const selectedDate = req.query.date ||
                new Date().toLocaleDateString("en-CA", {
                    timeZone: "America/New_York"
                });
    
            
            const date = new Date(selectedDate);
    
            if (
                typeof selectedDate !== "string" ||
                !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ||
                Number.isNaN(date.getTime()) ||
                date.toISOString().slice(0, 10) !== selectedDate
            ) {
                return res.status(400).send("Invalid date");
            }
    
            //Get daily log for selected date
            const dailyLog = await DailyLog.findOne({
                user: req.user.id,
                date: date
            });
    
            //Get user's Oura access token
            const user = await User.findById(req.user.id)
                .select("+ouraauthAccess");
    
            const ouraConnected = Boolean(user?.ouraauthAccess);
            
            let ouraReadiness = null;
            let ouraSleep = null;
            let ouraActivity = null;

            let ouraError = false;
            let sleepError = false;
            let activityError = false;

            let readinessHistory = [];
    
            // Fetch Oura data for selected date
            if (ouraConnected) {
                    const startDate = new Date(selectedDate);
            
                    startDate.setUTCDate(startDate.getUTCDate() - 29);
            
                    const start = startDate.toISOString().slice(0, 10);
                    const endDate = new Date(selectedDate);
                    endDate.setUTCDate(endDate.getUTCDate() + 1);
                    const end = endDate.toISOString().slice(0, 10);

            
                    const [readinessResult, sleepResult, activityResult] = 
                    
                        await Promise.allSettled([
                            fetchOuraData(
                                "daily_readiness",
                                user.ouraauthAccess,
                                start,
                                selectedDate
                            ),
                            fetchOuraData(
                                "daily_sleep",
                                user.ouraauthAccess,
                                selectedDate,
                                selectedDate
                            ),
                            fetchOuraData(
                                "daily_activity",
                                user.ouraauthAccess,
                                selectedDate,
                                end
                            )
                        ]);
                            
                    //Readiness 
                if (readinessResult.status === "fulfilled") {
                    readinessHistory = readinessResult.value.data || [];
            
                    ouraReadiness = readinessHistory.find(
                        record => record.day === selectedDate
                    ) || null;
            
                } else {
                    ouraError = true;
                    console.error("Unable to fetch Oura readiness");
                }

                //sleep
                if (sleepResult.status === "fulfilled") {
            
                    ouraSleep = (sleepResult.value.data || []).find(
                        record => record.day === selectedDate
                    ) || null;
            
                } else {
                    sleepError = true;
                    console.error("Unable to fetch Oura sleep");
                }

                //Activity
                if (activityResult.status === "fulfilled") {

                    console.log("Selected date:", selectedDate);

                    console.log( "Available activity dates:",
                                (activityResult.value.data || []).map(record => record.day)
                    );
            
                    ouraActivity = (activityResult.value.data || []).find(
                        record => record.day === selectedDate
                    ) || null;
            
                } else {
                    activityError = true;
                    console.error("Unable to fetch Oura activity");
                }
            }
    
            //Render daily log
            res.set("Cache-Control", "no-store");

            console.log("Selected date:", selectedDate);
            console.log("Has readiness:", Boolean(ouraReadiness));
            console.log("Has sleep:", Boolean(ouraSleep));
            console.log("Has activity:", Boolean(ouraActivity));
    
            res.render("dailyLog.ejs", {
                dailyLog: dailyLog,
                user: req.user,
                symptoms: SYMP,
                selectedDate: selectedDate,
                ouraConnected: ouraConnected,
                ouraReadiness: ouraReadiness,
                ouraSleep: ouraSleep,
                ouraActivity: ouraActivity,
                ouraError: ouraError,
                sleepError: sleepError,
                activityError: activityError,
                readinessHistory: readinessHistory
            });
    
        } catch (err) {
            console.error("Unable to load daily log");
            res.status(500).send("Unable to load daily log");
        }
    },
    createDailyLog: async (req, res) => {
        try {
            const selectedSymptoms = [].concat(
                req.body.symptoms || []
            );

            const symptoms = SYMP.filter((symptom) => (
                selectedSymptoms.includes(symptom.name)
            ));

            const periodStart = req.body.periodStart === "true";

            const dailyLog = await DailyLog.create({
                user: req.user.id,
                date: req.body.date,
                symptoms: symptoms,
                notes: req.body.notes,
                flow: req.body.flow,
                periodStart: periodStart,
                phase: req.body.phase,
            });
            res.redirect("/calendar");
        }catch (err){
            console.log(err);
        }
    },

    updateDailyLog: async (req, res) => {
        try {
            const selectedSymptoms = [].concat(
                req.body.symptoms || []
            );
    
            const symptoms = SYMP.filter((symptom) => (
                selectedSymptoms.includes(symptom.name)
            ));
    
            const periodStart = req.body.periodStart === "true";
    
            const dailyLog = await DailyLog.findOneAndUpdate(
                {
                    _id: req.params.id,
                    user: req.user.id
                },
                {
                    $set: {
                        symptoms: symptoms,
                        notes: req.body.notes,
                        flow: req.body.flow,
                        periodStart: periodStart,
                        phase: req.body.phase
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );
    
            if (!dailyLog) {
                return res.status(404).send("Daily log not found");
            }
    
            res.redirect("/calendar");
    
        } catch (err) {
            res.status(500).send("Unable to update daily log");
        }
    },
    
    deleteDailyLog: async (req, res) => {
        try {
            const dailyLog = await DailyLog.findOneAndDelete({
                _id: req.params.id,
                user: req.user.id
            });
    
            if (!dailyLog) {
                return res.status(404).send("Daily log not found");
            }
    
            res.redirect("/calendar");
    
        } catch (err) {
            res.status(500).send("Unable to delete daily log");
        }
    }
};

//date of the log


//phrase of the period

//flow - get flow
//leave it for recording since even if you dont have period, you might still have bleeding.

//the symptpoms - get symptoms? 

//pharse of the period - get pharse? 




//notes about the period



