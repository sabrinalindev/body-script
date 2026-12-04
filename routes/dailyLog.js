const express = require("express");
const router = express.Router();
const dailyLogController = require("../controllers/dailyLog");
const { ensureAuth } = require("../middleware/auth");

router.get("/", ensureAuth, dailyLogController.getDailyLog);
router.post("/", ensureAuth, dailyLogController.createDailyLog);
router.put("/:id", ensureAuth, dailyLogController.updateDailyLog);
router.delete("/:id", ensureAuth, dailyLogController.deleteDailyLog);

module.exports = router;