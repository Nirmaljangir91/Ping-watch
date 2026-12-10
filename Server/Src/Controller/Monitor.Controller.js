const mongoose = require("mongoose");
const Monitor = require("../models/Monitor.js");
const Check = require("../models/Check.js");
const Incident = require("../models/Incident.js");
const StatusPage = require("../models/StatusPage.js");
const ApiError = require("../Utills/ApiError.Util.js");
const ApiResponse = require("../Utills/ApiResponse.Util.js");
const asyncHandler = require("../Utills/AsyncHandle.Util.js");
const { validateMonitorUrl } = require("../Utills/ssrfGuard.Util.js");
const { probeUrl, executeMonitorCheck } = require("../Services/ping.Service.js");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "monitor") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label} ID.`);
  }
}

async function computeUptimeForWindow(monitorId, hours) {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  const [agg] = await Check.aggregate([
    {
      $match: {
        monitor: new mongoose.Types.ObjectId(monitorId),
        checkedAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        passed: { $sum: { $cond: ["$ok", 1, 0] } },
        avgLatencyMs: { $avg: "$responseMs" },
      },
    },
  ]);

  if (!agg || agg.total === 0) {
    return { uptimePct: null, total: 0, avgLatencyMs: null };
  }

  return {
    uptimePct: Number(((agg.passed / agg.total) * 100).toFixed(2)),
    total: agg.total,
    avgLatencyMs: Math.round(agg.avgLatencyMs),
  };
}

/**
 * GET /api/monitors
 */
exports.getMonitors = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { status, tag, search } = req.query;

  const allUserMonitors = await Monitor.find({ user: userId })
    .sort({ createdAt: -1 })
    .lean();

  const summary = {
    total: allUserMonitors.length,
    up: 0,
    down: 0,
    degraded: 0,
    paused: 0,
    pending: 0,
    avgResponseMs: null,
    uptime24h: null,
    uptime30d: null,
  };

  let latencySum = 0;
  let latencyCount = 0;

  for (const m of allUserMonitors) {
    if (m.isPaused) {
      summary.paused += 1;
    } else if (m.status === "up") {
      summary.up += 1;
    } else if (m.status === "down") {
      summary.down += 1;
    } else if (m.status === "degraded") {
      summary.degraded += 1;
    } else {
      summary.pending += 1;
    }

    if (typeof m.lastResponseMs === "number" && !m.isPaused) {
      latencySum += m.lastResponseMs;
      latencyCount += 1;
    }
  }

  if (latencyCount > 0) {
    summary.avgResponseMs = Math.round(latencySum / latencyCount);
  }

  const nowMs = Date.now();
  const since24h = new Date(nowMs - 24 * 60 * 60 * 1000);
  const since30d = new Date(nowMs - 30 * 24 * 60 * 60 * 1000);
  const monitorIds = allUserMonitors.map((m) => m._id);

  const uptime24hByMonitor = new Map();
  const uptime30dByMonitor = new Map();
  const recentChecksByMonitor = new Map();

  if (monitorIds.length > 0) {
    const [agg24h, agg30d, recentRaw] = await Promise.all([
      Check.aggregate([
        {
          $match: {
            monitor: { $in: monitorIds },
            checkedAt: { $gte: since24h },
          },
        },
        {
          $group: {
            _id: "$monitor",
            total: { $sum: 1 },
            passed: { $sum: { $cond: ["$ok", 1, 0] } },
            avgResponseMs: { $avg: "$responseMs" },
          },
        },
      ]),
      Check.aggregate([
        {
          $match: {
            monitor: { $in: monitorIds },
            checkedAt: { $gte: since30d },
          },
        },
        {
          $group: {
            _id: "$monitor",
            total: { $sum: 1 },
            passed: { $sum: { $cond: ["$ok", 1, 0] } },
          },
        },
      ]),
      Check.aggregate([
        {
          $match: {
            monitor: { $in: monitorIds },
            checkedAt: { $gte: since24h },
          },
        },
        { $sort: { checkedAt: -1 } },
        {
          $group: {
            _id: "$monitor",
            checks: {
              $push: {
                ok: "$ok",
                checkedAt: "$checkedAt",
                responseMs: "$responseMs",
              },
            },
          },
        },
        {
          $project: {
            checks: { $slice: ["$checks", 24] },
          },
        },
      ]),
    ]);

    let fleetTotal24 = 0;
    let fleetPassed24 = 0;
    for (const row of agg24h) {
      fleetTotal24 += row.total;
      fleetPassed24 += row.passed;
      uptime24hByMonitor.set(String(row._id), {
        uptime24h: Number(((row.passed / row.total) * 100).toFixed(2)),
        avgResponseMs24h: Math.round(row.avgResponseMs),
      });
    }
    if (fleetTotal24 > 0) {
      summary.uptime24h = Number(((fleetPassed24 / fleetTotal24) * 100).toFixed(2));
    }

    let fleetTotal30 = 0;
    let fleetPassed30 = 0;
    for (const row of agg30d) {
      fleetTotal30 += row.total;
      fleetPassed30 += row.passed;
      uptime30dByMonitor.set(
        String(row._id),
        Number(((row.passed / row.total) * 100).toFixed(2))
      );
    }
    if (fleetTotal30 > 0) {
      summary.uptime30d = Number(((fleetPassed30 / fleetTotal30) * 100).toFixed(2));
    }

    for (const row of recentRaw) {
      recentChecksByMonitor.set(String(row._id), row.checks.reverse());
    }
  }

  let filtered = allUserMonitors;

  if (status && typeof status === "string" && status !== "all") {
    if (status === "paused") {
      filtered = filtered.filter((m) => m.isPaused);
    } else {
      filtered = filtered.filter((m) => !m.isPaused && m.status === status);
    }
  }

  if (tag && typeof tag === "string" && tag !== "all") {
    filtered = filtered.filter((m) => Array.isArray(m.tags) && m.tags.includes(tag));
  }

  if (search && typeof search === "string" && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filtered = filtered.filter((m) => regex.test(m.name) || regex.test(m.url));
  }

  const enriched = filtered.map((m) => {
    const idStr = String(m._id);
    const stats24 = uptime24hByMonitor.get(idStr);
    return {
      ...m,
      uptime24h: stats24 ? stats24.uptime24h : null,
      avgResponseMs24h: stats24 ? stats24.avgResponseMs24h : null,
      uptime30d: uptime30dByMonitor.has(idStr) ? uptime30dByMonitor.get(idStr) : null,
      recentChecks: recentChecksByMonitor.get(idStr) || [],
    };
  });

  return res.status(200).json(
    new ApiResponse(200, "Monitors fetched successfully", {
      monitors: enriched,
      summary,
    })
  );
});

/**
 * POST /api/monitors
 */
exports.createMonitor = asyncHandler(async (req, res) => {
  await validateMonitorUrl(req.body.url);

  const monitor = await Monitor.create({
    ...req.body,
    user: req.user.userId,
    status: "pending",
    nextCheckAt: new Date(),
  });

  return res
    .status(201)
    .json(new ApiResponse(201, "Monitor created successfully", monitor));
});

/**
 * POST /api/monitors/test
 */
exports.testMonitorUrl = asyncHandler(async (req, res) => {
  await validateMonitorUrl(req.body.url);
  const result = await probeUrl(req.body);

  return res
    .status(200)
    .json(new ApiResponse(200, "Endpoint probe completed", result));
});

/**
 * GET /api/monitors/:id
 */
exports.getMonitorById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const monitor = await Monitor.findOne({
    _id: id,
    user: req.user.userId,
  }).lean();

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  const [stats24h, stats7d, stats30d, recentChecks, recentIncidents] =
    await Promise.all([
      computeUptimeForWindow(id, 24),
      computeUptimeForWindow(id, 24 * 7),
      computeUptimeForWindow(id, 24 * 30),
      Check.find({ monitor: id, user: req.user.userId })
        .sort({ checkedAt: -1 })
        .limit(50)
        .lean(),
      Incident.find({ monitor: id, user: req.user.userId })
        .sort({ startedAt: -1 })
        .limit(20)
        .lean(),
    ]);

  return res.status(200).json(
    new ApiResponse(200, "Monitor details fetched successfully", {
      monitor,
      stats: {
        uptime24h: stats24h.uptimePct,
        uptime7d: stats7d.uptimePct,
        uptime30d: stats30d.uptimePct,
        avgLatency24h: stats24h.avgLatencyMs,
        totalChecks24h: stats24h.total,
      },
      recentChecks,
      recentIncidents,
    })
  );
});

/**
 * PUT /api/monitors/:id
 */
exports.updateMonitor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  if (req.body.url) {
    await validateMonitorUrl(req.body.url);
  }

  const monitor = await Monitor.findOneAndUpdate(
    { _id: id, user: req.user.userId },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Monitor updated successfully", monitor));
});

/**
 * PATCH /api/monitors/:id/pause
 */
exports.pauseMonitor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const monitor = await Monitor.findOneAndUpdate(
    { _id: id, user: req.user.userId },
    { $set: { isPaused: true } },
    { new: true }
  );

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Monitor paused successfully", monitor));
});

/**
 * PATCH /api/monitors/:id/resume
 */
exports.resumeMonitor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const monitor = await Monitor.findOneAndUpdate(
    { _id: id, user: req.user.userId },
    {
      $set: {
        isPaused: false,
        status: "pending",
        consecutiveFailures: 0,
        nextCheckAt: new Date(),
      },
    },
    { new: true }
  );

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Monitor resumed successfully", monitor));
});

/**
 * POST /api/monitors/:id/check
 */
exports.triggerMonitorCheck = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const monitor = await Monitor.findOne({
    _id: id,
    user: req.user.userId,
  });

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  const outcome = await executeMonitorCheck(monitor);

  return res
    .status(200)
    .json(new ApiResponse(200, "Manual check completed", outcome));
});

/**
 * GET /api/monitors/:id/checks
 */
exports.getMonitorChecks = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const monitor = await Monitor.findOne({
    _id: id,
    user: req.user.userId,
  }).select("_id");

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  const hours = Math.min(Math.max(Number(req.query.hours) || 24, 1), 24 * 30);
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 500);
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const checks = await Check.find({
    monitor: id,
    user: req.user.userId,
    checkedAt: { $gte: since },
  })
    .sort({ checkedAt: -1 })
    .limit(limit)
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, "Monitor checks fetched successfully", checks));
});

/**
 * DELETE /api/monitors/:id
 */
exports.deleteMonitor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidObjectId(id);

  const monitor = await Monitor.findOneAndDelete({
    _id: id,
    user: req.user.userId,
  });

  if (!monitor) {
    throw new ApiError(404, "Monitor not found.");
  }

  await Promise.all([
    Check.deleteMany({ monitor: id, user: req.user.userId }),
    Incident.deleteMany({ monitor: id, user: req.user.userId }),
    StatusPage.updateMany(
      { user: req.user.userId },
      { $pull: { monitors: monitor._id } }
    ),
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, "Monitor deleted successfully", { id }));
});
