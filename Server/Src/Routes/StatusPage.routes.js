const express = require("express");
const router = express.Router();
const { auth } = require("../Middleware/auth.middleware.js");
const validate = require("../Middleware/validate.middleware.js");
const {
  createStatusPageSchema,
  updateStatusPageSchema,
} = require("../Validator/statusPage.Schema.js");
const {
  getStatusPages,
  getStatusPageById,
  createStatusPage,
  updateStatusPage,
  deleteStatusPage,
} = require("../Controller/StatusPage.Controller.js");

router.use(auth);

router.get("/", getStatusPages);
router.get("/:id", getStatusPageById);
router.post("/", validate(createStatusPageSchema), createStatusPage);
router.put("/:id", validate(updateStatusPageSchema), updateStatusPage);
router.delete("/:id", deleteStatusPage);

module.exports = router;
