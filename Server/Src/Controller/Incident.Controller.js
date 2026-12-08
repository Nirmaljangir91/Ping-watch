const mongoose = require("mongoose");
const Incident = require("../models/Incident.js");
const ApiError = require("../Utills/ApiError.Util.js");
const ApiResponse = require("../Utills/ApiResponse.Util.js");
const asyncHandler = require("../Utills/AsyncHandle.Util.js");

function assertValidObjectId(id, label = "incident") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} ID.`);
  }
}

/**
 * GET /api/incidents
 * Lists incidents owned by the authenticated user with optional status, monitorId, and days filters.
 */
exports.getIncidents = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { status, monitorId, days } = req.query;

  const windowDays = Math.min(Math.max(Number(days) || 30, 1), 365);
  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);

  const baseFilter = {
    user: userId,
    startedAt: { $gte: since },
  };

  if (monitorId && typeof monitorId === "string") {
    assertValidObjectId(monitorId, "monitor");
    baseFilter.monitor = monitorId;
  }

  const allInWindow = await Incident.find(baseFilter)
    .populate("monitor", "name url status")
    .sort({ startedAt: -1 })
    .lean();

  const summary = {
    total: allInWindow.length,
    ongoing: 0,
    acknowledged: 0,
    resolved: 0,
  };

  for (const inc of allInWindow) {
    if (inc.status === "ongoing") summary.ongoing += 1;
    else if (inc.status === "acknowledged") summary.acknowledged += 1;
    else if (inc.status === "resolved") summary.resolved += 1;
  }

  let incidents = allInWindow;
  if (
    status &&
    typeof status === "string" &&
    ["ongoing", "acknowledged", "resolved"].includes(status)
  ) {
    incidents = allInWindow.filter((inc) => inc.status === status);
  }

  return res.status(200).json(
    new ApiResponse(200, "Incidents fetched successfully", {
      incidents,
      summary,
    })
  );
});

/**
 * PATCH /api/incidents/:id/acknowledge
 */
exports.acknowledgeIncident = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const incident = await Incident.findOne({
    _id: id,
    user: req.user.userId,
  });

  if (!incident) {
    throw new ApiError(404, "Incident not found.");
  }

  if (incident.status === "resolved" || incident.resolvedAt) {
    throw new ApiError(400, "Resolved incidents cannot be acknowledged.");
  }

  incident.status = "acknowledged";
  if (!incident.acknowledgedAt) {
    incident.acknowledgedAt = new Date();
  }
  await incident.save();

  return res
    .status(200)
    .json(new ApiResponse(200, "Incident acknowledged", incident));
});

/**
 * PATCH /api/incidents/:id/resolve
 */
exports.resolveIncident = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const incident = await Incident.findOne({
    _id: id,
    user: req.user.userId,
  });

  if (!incident) {
    throw new ApiError(404, "Incident not found.");
  }

  if (incident.status !== "resolved") {
    incident.status = "resolved";
    incident.resolvedAt = incident.resolvedAt || new Date();
    await incident.save();
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Incident resolved", incident));
});
