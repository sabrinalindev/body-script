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
            let ouraError = false;
            let readinessHistory = [];
    
            // Fetch Oura data for selected date
            if (ouraConnected) {
                try {
                    const startDate = new Date(selectedDate);
            
                    startDate.setUTCDate(startDate.getUTCDate() - 29);
            
                    const start = startDate.toISOString().slice(0, 10);
            
                    const readinessData = await fetchOuraData(
                        "daily_readiness",
                        user.ouraauthAccess,
                        start,
                        selectedDate
                    );
            
                    readinessHistory = readinessData.data || [];
            
                    ouraReadiness = readinessHistory.find(
                        record => record.day === selectedDate
                    ) || null;
            
                } catch (err) {
                    ouraError = true;
                    console.error("Unable to fetch Oura readiness");
                }
            }
    
            //Render daily log
            res.set("Cache-Control", "no-store");
    
            res.render("dailyLog.ejs", {
                dailyLog: dailyLog,
                user: req.user,
                symptoms: SYMP,
                selectedDate: selectedDate,
                ouraConnected: ouraConnected,
                ouraReadiness: ouraReadiness,
                ouraError: ouraError,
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



