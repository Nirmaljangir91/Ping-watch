const mongoose = require("mongoose");
const StatusPage = require("../models/StatusPage.js");
const Monitor = require("../models/Monitor.js");
const Check = require("../models/Check.js");
const Incident = require("../models/Incident.js");
const ApiError = require("../Utills/ApiError.Util.js");
const ApiResponse = require("../Utills/ApiResponse.Util.js");
const asyncHandler = require("../Utills/AsyncHandle.Util.js");

function assertValidObjectId(id, label = "status page") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} ID.`);
  }
}

async function assertMonitorsOwnedByUser(monitorIds, userId) {
  if (!Array.isArray(monitorIds) || monitorIds.length === 0) return;

  const ownedCount = await Monitor.countDocuments({
    _id: { $in: monitorIds },
    user: userId,
  });

  if (ownedCount !== monitorIds.length) {
    throw new ApiError(
      400,
      "One or more selected monitors do not belong to your workspace."
    );
  }
}

/**
 * GET /api/status-pages
 */
exports.getStatusPages = asyncHandler(async (req, res) => {
  const statusPages = await StatusPage.find({ user: req.user.userId })
    .populate("monitors", "name url status isPaused lastResponseMs lastCheckedAt")
    .sort({ createdAt: -1 })
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, "Status pages fetched successfully", statusPages));
});

/**
 * GET /api/status-pages/:id
 */
exports.getStatusPageById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const page = await StatusPage.findOne({
    _id: id,
    user: req.user.userId,
  })
    .populate("monitors", "name url status isPaused lastResponseMs lastCheckedAt")
    .lean();

  if (!page) {
    throw new ApiError(404, "Status page not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Status page fetched successfully", page));
});

/**
 * POST /api/status-pages
 */
exports.createStatusPage = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  await assertMonitorsOwnedByUser(req.body.monitors, userId);

  const page = await StatusPage.create({
    ...req.body,
    user: userId,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, "Status page created successfully", page));
});

/**
 * PUT /api/status-pages/:id
 */
exports.updateStatusPage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  if (req.body.monitors) {
    await assertMonitorsOwnedByUser(req.body.monitors, req.user.userId);
  }

  const page = await StatusPage.findOneAndUpdate(
    { _id: id, user: req.user.userId },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!page) {
    throw new ApiError(404, "Status page not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Status page updated successfully", page));
});

/**
 * DELETE /api/status-pages/:id
 */
exports.deleteStatusPage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const page = await StatusPage.findOneAndDelete({
    _id: id,
    user: req.user.userId,
  });

  if (!page) {
    throw new ApiError(404, "Status page not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Status page deleted successfully", { id }));
});

/**
 * GET /api/public/status/:slug
 * Public sanitized status page endpoint. Only exposes pages with isPublic: true.
 */
exports.getPublicStatusPage = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "")
    .trim()
    .toLowerCase();

  const page = await StatusPage.findOne({ slug, isPublic: true })
    .populate("monitors", "name url status isPaused lastResponseMs lastCheckedAt")
    .lean();

  if (!page) {
    throw new ApiError(404, "Public status page not found.");
  }

  const monitors = Array.isArray(page.monitors) ? page.monitors : [];
  const monitorIds = monitors.map((m) => m._id);
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  let checksByMonitor = new Map();
  let recentIncidents = [];

  if (monitorIds.length > 0) {
    const [recentChecks, incidents] = await Promise.all([
      Check.find({
        monitor: { $in: monitorIds },
        checkedAt: { $gte: since24h },
      })
        .select("monitor ok responseMs checkedAt")
        .sort({ checkedAt: -1 })
        .lean(),
      Incident.find({ monitor: { $in: monitorIds } })
        .select("monitor status startedAt resolvedAt reason")
        .populate("monitor", "name")
        .sort({ startedAt: -1 })
        .limit(10)
        .lean(),
    ]);

    for (const chk of recentChecks) {
      const key = String(chk.monitor);
      if (!checksByMonitor.has(key)) {
        checksByMonitor.set(key, []);
      }
      checksByMonitor.get(key).push(chk);
    }

    recentIncidents = incidents.map((inc) => ({
      id: inc._id,
      monitorName: inc.monitor?.name || "Service",
      status: inc.status,
      startedAt: inc.startedAt,
      resolvedAt: inc.resolvedAt,
      reason: inc.reason,
    }));
  }

  let hasDown = false;
  let hasDegraded = false;

  const publicMonitors = monitors.map((m) => {
    if (!m.isPaused) {
      if (m.status === "down") hasDown = true;
      else if (m.status === "degraded") hasDegraded = true;
    }

    const list = checksByMonitor.get(String(m._id)) || [];
    const passed = list.filter((c) => c.ok).length;
    const uptime24h =
      list.length > 0 ? Number(((passed / list.length) * 100).toFixed(2)) : null;

    return {
      id: m._id,
      name: m.name,
      url: m.url,
      status: m.isPaused ? "paused" : m.status,
      lastResponseMs: m.lastResponseMs,
      lastCheckedAt: m.lastCheckedAt,
      uptime24h,
      recentChecks: list.slice(0, 30).map((c) => ({
        ok: c.ok,
        responseMs: c.responseMs,
        checkedAt: c.checkedAt,
      })),
    };
  });

  const overallStatus = hasDown
    ? "down"
    : hasDegraded
      ? "degraded"
      : "operational";

  return res.status(200).json(
    new ApiResponse(200, "Public status page fetched successfully", {
      title: page.title,
      slug: page.slug,
      description: page.description,
      overallStatus,
      monitors: publicMonitors,
      recentIncidents,
      updatedAt: page.updatedAt,
    })
  );
});
