const express = require("express");
const router = express.Router();

const ouraController = require("../controllers/oura");
const { ensureAuth } = require("../middleware/auth");

router.get("/", ensureAuth, ouraController.getOura);
router.get("/connect", ensureAuth, ouraController.connectOura);
router.post("/disconnect", ensureAuth, ouraController.disconnectOura);

module.exports = router;