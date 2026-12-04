const DailyLog = require("../models/DailyLog");
//day js for predict cycle
const dayjs = require("dayjs");

module.exports = {
    getCalendar: async (req, res) => {
        try {
            const dailyLog = await DailyLog.find({
                user: req.user.id
            }).sort({ date: -1 });

            const actualPeriodStarts = dailyLog
               .filter(log => log.periodStart === true)
               .map(log => log.date.toISOString().slice(0, 10))
               .filter(date => date <= dayjs().format("YYYY-MM-DD"))
                .sort();

            //after using fullcalendar, need to convert for MONGODB
            const events = dailyLog.map(log => ({
                title: log.periodStart
                   ? "Period started"
                   : log.flow !== "none"
                      ? log.flow
                      : "Logged",
                      
                start: log.date.toISOString().slice(0, 10),
                allDay: true,
                color: log.periodStart
                   ? "#87394F"
                   : log.flow !== "none"
                   ? "#C97B84"
                   : "#B9A28B"
            }));

            res.render("calendar.ejs", {
                events: events,
                user: req.user,
                actualPeriodStarts: actualPeriodStarts

            });

        } catch (err) {
            res.status(500).send("Unable to load calendar");
        }
    }
};