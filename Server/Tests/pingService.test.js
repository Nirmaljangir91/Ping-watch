const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { probeUrl, executeMonitorCheck } = require("../Src/Services/ping.Service.js");
const { runDueChecksOnce } = require("../Src/Workers/ping.Worker.js");

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];

describe("Ping Service & Worker", () => {
  it("marks probe ok when status code and keyword match", async () => {
    const result = await probeUrl(
      {
        url: "https://example.com/health",
        expectedStatusCodes: [200],
        keyword: "healthy",
      },
      {
        lookupFn: publicLookup,
        fetchFn: async () =>
          new Response('{"status":"healthy"}', { status: 200 }),
      }
    );

    assert.equal(result.ok, true);
    assert.equal(result.statusCode, 200);
    assert.equal(result.error, null);
    assert.ok(result.responseMs >= 1);
  });

  it("fails when keyword is missing or status code mismatches", async () => {
    const badKeyword = await probeUrl(
      {
        url: "https://example.com/health",
        expectedStatusCodes: [200],
        keyword: "healthy",
      },
      {
        lookupFn: publicLookup,
        fetchFn: async () => new Response('{"status":"degraded"}', { status: 200 }),
      }
    );
    assert.equal(badKeyword.ok, false);
    assert.match(badKeyword.error, /Expected keyword/);

    const badStatus = await probeUrl(
      {
        url: "https://example.com/health",
        expectedStatusCodes: [200],
      },
      {
        lookupFn: publicLookup,
        fetchFn: async () => new Response("Gateway Timeout", { status: 504 }),
      }
    );
    assert.equal(badStatus.ok, false);
    assert.equal(badStatus.statusCode, 504);
    assert.match(badStatus.error, /504/);
  });

  it("blocks SSRF redirects to private IP addresses", async () => {
    const result = await probeUrl(
      { url: "https://example.com/redirect" },
      {
        lookupFn: publicLookup,
        fetchFn: async () =>
          new Response(null, {
            status: 302,
            headers: { location: "http://169.254.169.254/latest/meta-data/" },
          }),
      }
    );

    assert.equal(result.ok, false);
    assert.match(result.error, /Private or reserved IP/i);
  });

  it("transitions monitor degraded -> down -> up and opens/resolves Incident at threshold", async () => {
    const createdChecks = [];
    const createdIncidents = [];
    const sentEmails = [];

    let currentMonitor = {
      _id: "mon_1",
      user: "user_1",
      name: "API",
      url: "https://api.example.com/health",
      intervalSec: 60,
      timeoutMs: 5000,
      expectedStatusCodes: [200],
      failureThreshold: 2,
      status: "pending",
      consecutiveFailures: 0,
      lastStatusChangeAt: null,
    };

    const makeDeps = (statusToReturn) => ({
      lookupFn: publicLookup,
      fetchFn: async () => new Response("body", { status: statusToReturn }),
      CheckModel: {
        create: async (doc) => {
          createdChecks.push(doc);
          return doc;
        },
      },
      IncidentModel: {
        findOne: async () =>
          createdIncidents.find((i) => i.resolvedAt === null) || null,
        create: async (doc) => {
          const inc = {
            resolvedAt: null,
            ...doc,
            save: async () => inc,
          };
          createdIncidents.push(inc);
          return inc;
        },
      },
      MonitorModel: {
        findByIdAndUpdate: async (_id, update) => {
          currentMonitor = { ...currentMonitor, ...update.$set };
          return currentMonitor;
        },
      },
      UserModel: {
        findById: () => ({
          select: async () => ({ email: "owner@example.com" }),
        }),
      },
      sendIncidentEmail: async (payload) => {
        sentEmails.push(payload);
        return true;
      },
    });

    // 1st failure: degraded, no incident yet
    await executeMonitorCheck(currentMonitor, makeDeps(500));
    assert.equal(currentMonitor.status, "degraded");
    assert.equal(currentMonitor.consecutiveFailures, 1);
    assert.equal(createdIncidents.length, 0);

    // 2nd consecutive failure: reaches threshold=2 -> down + incident + alert
    await executeMonitorCheck(currentMonitor, makeDeps(500));
    assert.equal(currentMonitor.status, "down");
    assert.equal(currentMonitor.consecutiveFailures, 2);
    assert.equal(createdIncidents.length, 1);
    assert.equal(createdIncidents[0].status, "ongoing");
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].event, "down");

    // Recovery: up + resolves incident + recovery email
    await executeMonitorCheck(currentMonitor, makeDeps(200));
    assert.equal(currentMonitor.status, "up");
    assert.equal(currentMonitor.consecutiveFailures, 0);
    assert.equal(createdIncidents[0].status, "resolved");
    assert.ok(createdIncidents[0].resolvedAt instanceof Date);
    assert.equal(sentEmails.length, 2);
    assert.equal(sentEmails[1].event, "resolved");
    assert.equal(createdChecks.length, 3);
  });

  it("runDueChecksOnce processes due monitors", async () => {
    const executedIds = [];
    const fakeMonitors = [{ _id: "m1" }, { _id: "m2" }];

    const res = await runDueChecksOnce({
      MonitorModel: {
        find: () => ({
          sort: () => ({
            limit: async () => fakeMonitors,
          }),
        }),
      },
      executeMonitorCheck: async (m) => {
        executedIds.push(m._id);
      },
    });

    assert.equal(res.skipped, false);
    assert.equal(res.processed, 2);
    assert.deepEqual(executedIds, ["m1", "m2"]);
  });
});
