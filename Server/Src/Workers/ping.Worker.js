const Monitor = require("../models/Monitor.js");
const { executeMonitorCheck } = require("../Services/ping.Service.js");

const DEFAULT_POLL_INTERVAL_MS = 15 * 1000;
const DEFAULT_BATCH_SIZE = 20;
const DEFAULT_CONCURRENCY = 5;

let intervalHandle = null;
let isTickRunning = false;

/**
 * Queries due monitors and runs synthetic checks with bounded concurrency.
 */
async function runDueChecksOnce(options = {}) {
  if (isTickRunning) return { skipped: true, processed: 0 };

  const MonitorModel = options.MonitorModel || Monitor;
  const checkExecutor = options.executeMonitorCheck || executeMonitorCheck;
  const batchSize = options.batchSize || DEFAULT_BATCH_SIZE;
  const concurrency = options.concurrency || DEFAULT_CONCURRENCY;

  isTickRunning = true;
  let processed = 0;

  try {
    const now = new Date();
    const dueMonitors = await MonitorModel.find({
      isPaused: false,
      nextCheckAt: { $lte: now },
    })
      .sort({ nextCheckAt: 1 })
      .limit(batchSize);

    if (dueMonitors.length === 0) {
      return { skipped: false, processed: 0 };
    }

    for (let i = 0; i < dueMonitors.length; i += concurrency) {
      const chunk = dueMonitors.slice(i, i + concurrency);
      const settled = await Promise.allSettled(
        chunk.map((monitor) => checkExecutor(monitor))
      );

      for (const item of settled) {
        if (item.status === "fulfilled") {
          processed += 1;
        } else {
          console.error(
            "[PingWorker] Monitor check failed unexpectedly:",
            item.reason?.message || item.reason
          );
        }
      }
    }

    return { skipped: false, processed };
  } catch (err) {
    console.error("[PingWorker] Tick error:", err.message);
    return { skipped: false, processed, error: err.message };
  } finally {
    isTickRunning = false;
  }
}

/**
 * Starts the background polling loop for due monitor checks.
 */
function startPingWorker(options = {}) {
  if (intervalHandle) return intervalHandle;

  const pollIntervalMs = options.pollIntervalMs || DEFAULT_POLL_INTERVAL_MS;

  // Run an initial sweep shortly after boot, then on interval
  const bootTimer = setTimeout(() => {
    runDueChecksOnce(options);
  }, 2000);
  if (typeof bootTimer.unref === "function") bootTimer.unref();

  intervalHandle = setInterval(() => {
    runDueChecksOnce(options);
  }, pollIntervalMs);

  if (typeof intervalHandle.unref === "function") intervalHandle.unref();

  console.log(`[PingWorker] Started (poll interval: ${pollIntervalMs}ms)`);
  return intervalHandle;
}

function stopPingWorker() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}

module.exports = {
  runDueChecksOnce,
  startPingWorker,
  stopPingWorker,
};
