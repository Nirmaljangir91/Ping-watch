const mongoose = require("mongoose");

const headerSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    value: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  { _id: false }
);

const monitorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    method: {
      type: String,
      enum: ["GET", "HEAD", "POST", "PUT"],
      default: "GET",
    },
    intervalSec: {
      type: Number,
      enum: [60, 300, 600, 1800],
      default: 300,
    },
    timeoutMs: {
      type: Number,
      min: 3000,
      max: 30000,
      default: 10000,
    },
    expectedStatusCodes: {
      type: [Number],
      default: [200],
    },
    headers: {
      type: [headerSchema],
      default: [],
    },
    keyword: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    failureThreshold: {
      type: Number,
      min: 1,
      max: 10,
      default: 2,
    },
    tags: {
      type: [String],
      default: [],
    },
    isPaused: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["up", "down", "degraded", "pending"],
      default: "pending",
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    lastStatusChangeAt: {
      type: Date,
      default: null,
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastResponseMs: {
      type: Number,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
    nextCheckAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

monitorSchema.index({ user: 1, createdAt: -1 });
monitorSchema.index({ isPaused: 1, nextCheckAt: 1 });

module.exports = mongoose.model("Monitor", monitorSchema);
