const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
  {
    monitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Monitor",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["ongoing", "acknowledged", "resolved"],
      default: "ongoing",
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    reason: {
      type: String,
      default: null,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    alertSent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ user: 1, startedAt: -1 });
incidentSchema.index({ monitor: 1, resolvedAt: 1 });

module.exports = mongoose.model("Incident", incidentSchema);
