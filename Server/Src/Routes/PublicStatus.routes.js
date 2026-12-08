const express = require("express");
const router = express.Router();
const { getPublicStatusPage } = require("../Controller/StatusPage.Controller.js");

router.get("/status/:slug", getPublicStatusPage);

module.exports = router;
