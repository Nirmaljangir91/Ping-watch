const express = require("express");
const router = express.Router();
const {
  registerUser,
  loginUser,
  logout,
  me,
  refresh,
  updateMe,
  deleteMe,
} = require("../Controller/User.Controller.js");
const validate = require("../Middleware/validate.middleware.js");
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} = require("../Validator/auth.Schema.js");
const { authLimiter } = require("../Middleware/rateLimit.middleware.js");
const {auth} = require("../Middleware/auth.middleware.js");

console.log("authLimiter:", typeof authLimiter);
console.log("validate:", typeof validate);
console.log("registerSchema:", typeof registerSchema);
console.log("registerUser:", typeof registerUser);
console.log("loginUser:", typeof loginUser);
// Registration and login protection
router.post("/reg", authLimiter, validate(registerSchema), registerUser);

router.post("/log", authLimiter, validate(loginSchema), loginUser);

// Refresh token endpoints
router.post("/refresh", refresh);
router.post("/logout", logout);

// Protected endpoints
router.get("/me", auth, me);
router.put("/me", auth, validate(updateProfileSchema), updateMe);
router.delete("/me", auth, deleteMe);

module.exports = router;
