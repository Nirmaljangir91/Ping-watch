const express = require("express");
const router = express.Router();
const { auth } = require("../Middleware/auth.middleware.js");
const {
  getIncidents,
  acknowledgeIncident,
  resolveIncident,
} = require("../Controller/Incident.Controller.js");

router.use(auth);

router.get("/", getIncidents);
router.patch("/:id/acknowledge", acknowledgeIncident);
router.patch("/:id/resolve", resolveIncident);

module.exports = router;
