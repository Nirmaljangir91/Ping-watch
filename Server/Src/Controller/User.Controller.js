const User = require("../models/User.js");
const Monitor = require("../models/Monitor.js");
const Check = require("../models/Check.js");
const Incident = require("../models/Incident.js");
const StatusPage = require("../models/StatusPage.js");
const ApiError = require("../Utills/ApiError.Util.js");
const asyncHandler = require("../Utills/AsyncHandle.Util.js");
const ApiResponse = require("../Utills/ApiResponse.Util.js");
const {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} = require("../Utills/Token.Util.js");

const { refereshCookieOpetions } = require("../Config/Cookie.config.js");

function formatUserPayload(user) {
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || null,
    timezone: user.timezone || "America/New_York",
    dateFormat: user.dateFormat || "YYYY-MM-DD",
    language: user.language || "en-US",
    createdAt: user.createdAt,
  };
}

exports.registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exitstingUser = await User.findOne({ email });
  if (exitstingUser) throw new ApiError(409, "User already exists");

  const user = await User.create({ name, email, password });

  res.status(201).json(
    new ApiResponse(201, "User registered successfully", {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    }),
  );
});

exports.loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (!user) throw new ApiError(404, "User not found");

  const isPasswordValid = await user.comparePassword(password, user.password);

  if (!isPasswordValid) throw new ApiError(401, "Invalid email or password");

  // Prepare user response
  const loggedInUser = await User.findById(user._id).select("-password");

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken();
  user.refreshTokenHash = hashRefreshToken(refreshToken);
  await user.save();

  res.cookie("refreshToken", refreshToken, refereshCookieOpetions);

  return res.status(200).json(
    new ApiResponse(200, "User logged in successfully", {
      accessToken,
      user: formatUserPayload(user),
    }),
  );
});

//Refresh Token Rotation
exports.refresh = asyncHandler(async (req, res) => {
  const oldToken = req.cookies?.refreshToken;

  if (!oldToken) throw new ApiError(401, "Refresh token not found");

  const oldHash = hashRefreshToken(oldToken);

  const newToken = generateRefreshToken();
  const newHash = hashRefreshToken(newToken);

  // Atomic replacement prevents reuse of the same token.
  const user = await User.findOneAndUpdate(
    {
      refreshTokenHash: oldHash,
    },
    {
      $set: { refreshTokenHash: newHash },
    },
    {
      returnDocument: "after",
    },
  );

  if (!user) {
    res.clearCookie("refreshToken", {
      ...refereshCookieOpetions,
      maxAge: undefined,
    });

    throw new ApiError(401, "Invalid refresh token");
  }

  const accessToken = generateAccessToken(user._id);

  res.cookie("refreshToken", newToken, refereshCookieOpetions);

  return res.status(200).json(
    new ApiResponse(200, "Token refreshed successfully", {
      accessToken: accessToken,
      user: formatUserPayload(user),
    }),
  );
});

// Logout user
exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;

  if (token) {
    await User.updateOne(
      { refreshTokenHash: hashRefreshToken(token) },
      { $unset: { refreshTokenHash: null } },
    );
  }

  res.clearCookie("refreshToken", {
    ...refereshCookieOpetions,
    maxAge: undefined,
  });

  return res.status(200).json(new ApiResponse(200, "User logged out successfully"));
});

// Get current user me
exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) throw new ApiError(404, "User not found");

  return res
    .status(200)
    .json(new ApiResponse(200, "User retrieved successfully", formatUserPayload(user)));
});

// Update current user profile
exports.updateMe = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.avatar !== undefined) updates.avatar = req.body.avatar;
  if (req.body.timezone !== undefined) updates.timezone = req.body.timezone;
  if (req.body.dateFormat !== undefined) updates.dateFormat = req.body.dateFormat;
  if (req.body.language !== undefined) updates.language = req.body.language;

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { $set: updates },
    { returnDocument: "after", runValidators: true },
  );

  if (!user) throw new ApiError(404, "User not found");

  return res.status(200).json(
    new ApiResponse(200, "Profile updated successfully", formatUserPayload(user)),
  );
});

// Delete current user account and all owned monitoring data
exports.deleteMe = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const user = await User.findByIdAndDelete(userId);
  if (!user) throw new ApiError(404, "User not found");

  await Promise.all([
    Monitor.deleteMany({ user: userId }),
    Check.deleteMany({ user: userId }),
    Incident.deleteMany({ user: userId }),
    StatusPage.deleteMany({ user: userId }),
  ]);

  res.clearCookie("refreshToken", {
    ...refereshCookieOpetions,
    maxAge: undefined,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, "Account deleted successfully"));
});
