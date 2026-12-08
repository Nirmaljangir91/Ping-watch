const Check = require("../models/Check.js");
const Incident = require("../models/Incident.js");
const Monitor = require("../models/Monitor.js");
const User = require("../models/User.js");
const { validateMonitorUrl } = require("../Utills/ssrfGuard.Util.js");
const { sendIncidentEmail } = require("./alert.Service.js");

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 512 * 1024;
const HOP_BY_HOP_HEADERS = new Set([
  "host",
  "content-length",
  "connection",
  "transfer-encoding",
  "keep-alive",
  "upgrade",
]);

function buildRequestHeaders(headersList = []) {
  const headers = {
    "User-Agent": "PingWatch-Monitor/1.0",
  };

  for (const item of headersList) {
    if (!item?.key) continue;
    const lower = item.key.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower)) continue;
    headers[item.key] = item.value ?? "";
  }

  return headers;
}

async function readBoundedText(response, maxBytes = MAX_BODY_BYTES) {
  if (!response.body || typeof response.body.getReader !== "function") {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let result = "";

  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      result += decoder.decode(value, { stream: true });
    }
    result += decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }

  return result;
}

/**
 * Executes a single SSRF-safe synthetic HTTP(S) probe against a target URL.
 */
async function probeUrl(config, options = {}) {
  const fetchFn = options.fetchFn || fetch;
  const lookupFn = options.lookupFn;
  const method = config.method || "GET";
  const timeoutMs = config.timeoutMs || 10000;
  const expectedStatusCodes =
    Array.isArray(config.expectedStatusCodes) && config.expectedStatusCodes.length > 0
      ? config.expectedStatusCodes
      : [200];
  const keyword = config.keyword || null;
  const reqHeaders = buildRequestHeaders(config.headers);

  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let currentUrl = config.url;
    let response = null;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      await validateMonitorUrl(currentUrl, { lookupFn });

      response = await fetchFn(currentUrl, {
        method,
        headers: reqHeaders,
        redirect: "manual",
        signal: controller.signal,
      });

      const isRedirect = REDIRECT_STATUSES.has(response.status);
      const location = response.headers?.get?.("location");

      if (isRedirect && location && !expectedStatusCodes.includes(response.status)) {
        if (hop === MAX_REDIRECTS) {
          const responseMs = Math.max(1, Math.round(performance.now() - startedAt));
          return {
            ok: false,
            statusCode: response.status,
            responseMs,
            error: `Too many redirects (>${MAX_REDIRECTS})`,
          };
        }

        // Drain body before following redirect
        await response.body?.cancel?.().catch(() => {});
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }

      break;
    }

    const responseMs = Math.max(1, Math.round(performance.now() - startedAt));
    const statusCode = response.status;

    if (!expectedStatusCodes.includes(statusCode)) {
      await response.body?.cancel?.().catch(() => {});
      return {
        ok: false,
        statusCode,
        responseMs,
        error: `Unexpected status code: HTTP ${statusCode}`,
      };
    }

    if (keyword && method !== "HEAD") {
      const bodyText = await readBoundedText(response);
      if (!bodyText.includes(keyword)) {
        return {
          ok: false,
          statusCode,
          responseMs,
          error: `Expected keyword "${keyword}" not found in response body`,
        };
      }
    } else {
      await response.body?.cancel?.().catch(() => {});
    }

    return {
      ok: true,
      statusCode,
      responseMs,
      error: null,
    };
  } catch (err) {
    const responseMs = Math.max(1, Math.round(performance.now() - startedAt));
    const isTimeout = err?.name === "AbortError";
    const errorMessage = isTimeout
      ? `Request timed out after ${timeoutMs}ms`
      : err?.cause?.code || err?.message || "Network error";

    return {
      ok: false,
      statusCode: null,
      responseMs,
      error: errorMessage,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Probes a persisted Monitor, stores a Check record, updates Monitor health state,
 * and opens or resolves Incident records based on consecutive failure thresholds.
 */
async function executeMonitorCheck(monitor, deps = {}) {
  const CheckModel = deps.CheckModel || Check;
  const IncidentModel = deps.IncidentModel || Incident;
  const MonitorModel = deps.MonitorModel || Monitor;
  const UserModel = deps.UserModel || User;
  const sendEmail = deps.sendIncidentEmail || sendIncidentEmail;

  const result = await probeUrl(monitor, deps);
  const now = new Date();

  const check = await CheckModel.create({
    monitor: monitor._id,
    user: monitor.user,
    ok: result.ok,
    statusCode: result.statusCode,
    responseMs: result.responseMs,
    error: result.error,
    checkedAt: now,
  });

  const previousStatus = monitor.status;
  let nextStatus = previousStatus;
  let consecutiveFailures = monitor.consecutiveFailures || 0;
  let lastStatusChangeAt = monitor.lastStatusChangeAt;

  if (result.ok) {
    consecutiveFailures = 0;
    nextStatus = "up";

    if (previousStatus !== "up") {
      lastStatusChangeAt = now;
    }

    const openIncident = await IncidentModel.findOne({
      monitor: monitor._id,
      resolvedAt: null,
    });

    if (openIncident) {
      openIncident.status = "resolved";
      openIncident.resolvedAt = now;
      await openIncident.save();

      if (openIncident.alertSent) {
        const owner = await UserModel.findById(monitor.user).select("email");
        await sendEmail({
          to: owner?.email,
          monitor,
          incident: openIncident,
          event: "resolved",
        });
      }
    }
  } else {
    consecutiveFailures += 1;
    const threshold = monitor.failureThreshold || 2;

    if (consecutiveFailures >= threshold) {
      nextStatus = "down";
      if (previousStatus !== "down") {
        lastStatusChangeAt = now;
      }

      const existingOpen = await IncidentModel.findOne({
        monitor: monitor._id,
        resolvedAt: null,
      });

      if (!existingOpen) {
        const incident = await IncidentModel.create({
          monitor: monitor._id,
          user: monitor.user,
          status: "ongoing",
          startedAt: now,
          resolvedAt: null,
          reason: result.error || `HTTP ${result.statusCode}`,
          statusCode: result.statusCode,
          alertSent: false,
        });

        const owner = await UserModel.findById(monitor.user).select("email");
        const sent = await sendEmail({
          to: owner?.email,
          monitor,
          incident,
          event: "down",
        });

        if (sent) {
          incident.alertSent = true;
          await incident.save();
        }
      }
    } else {
      nextStatus = "degraded";
      if (previousStatus !== "degraded") {
        lastStatusChangeAt = now;
      }
    }
  }

  const nextCheckAt = new Date(now.getTime() + (monitor.intervalSec || 300) * 1000);

  const updatedMonitor = await MonitorModel.findByIdAndUpdate(
    monitor._id,
    {
      $set: {
        status: nextStatus,
        consecutiveFailures,
        lastCheckedAt: now,
        lastStatusChangeAt,
        lastStatusCode: result.statusCode,
        lastResponseMs: result.responseMs,
        lastError: result.error,
        nextCheckAt,
      },
    },
    { new: true }
  );

  return {
    check,
    monitor: updatedMonitor,
    result,
  };
}

module.exports = {
  probeUrl,
  executeMonitorCheck,
  buildRequestHeaders,
};
