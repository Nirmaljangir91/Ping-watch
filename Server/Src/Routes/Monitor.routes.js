const express = require("express");
const router = express.Router();
const { auth } = require("../Middleware/auth.middleware.js");
const validate = require("../Middleware/validate.middleware.js");
const {
  createMonitorSchema,
  updateMonitorSchema,
  testMonitorUrlSchema,
} = require("../Validator/monitor.Schema.js");
const {
  getMonitors,
  createMonitor,
  testMonitorUrl,
  getMonitorById,
  updateMonitor,
  pauseMonitor,
  resumeMonitor,
  triggerMonitorCheck,
  getMonitorChecks,
  deleteMonitor,
} = require("../Controller/Monitor.Controller.js");

// All monitor routes are protected
router.use(auth);

router.get("/", getMonitors);
router.post("/", validate(createMonitorSchema), createMonitor);
router.post("/test", validate(testMonitorUrlSchema), testMonitorUrl);

router.get("/:id", getMonitorById);
router.put("/:id", validate(updateMonitorSchema), updateMonitor);
router.patch("/:id/pause", pauseMonitor);
router.patch("/:id/resume", resumeMonitor);
router.post("/:id/check", triggerMonitorCheck);
router.get("/:id/checks", getMonitorChecks);
router.delete("/:id", deleteMonitor);

module.exports = router;
