const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  createMonitorSchema,
  updateMonitorSchema,
  testMonitorUrlSchema,
} = require("../Src/Validator/monitor.Schema.js");

describe("Monitor Zod Validators", () => {
  it("applies defaults and validates a valid create payload", () => {
    const parsed = createMonitorSchema.parse({
      name: "  Production API  ",
      url: "https://api.example.com/health",
    });

    assert.equal(parsed.name, "Production API");
    assert.equal(parsed.method, "GET");
    assert.equal(parsed.intervalSec, 300);
    assert.equal(parsed.timeoutMs, 10000);
    assert.deepEqual(parsed.expectedStatusCodes, [200]);
    assert.equal(parsed.failureThreshold, 2);
    assert.deepEqual(parsed.headers, []);
    assert.deepEqual(parsed.tags, []);
  });

  it("rejects invalid intervals, out-of-range timeouts, bad URLs, and unknown fields", () => {
    assert.equal(
      createMonitorSchema.safeParse({
        name: "Test",
        url: "ftp://example.com",
      }).success,
      false
    );
    assert.equal(
      createMonitorSchema.safeParse({
        name: "Test",
        url: "https://example.com",
        intervalSec: 15,
      }).success,
      false
    );
    assert.equal(
      createMonitorSchema.safeParse({
        name: "Test",
        url: "https://example.com",
        timeoutMs: 500,
      }).success,
      false
    );
    assert.equal(
      createMonitorSchema.safeParse({
        name: "Test",
        url: "https://example.com",
        extraField: "not-allowed",
      }).success,
      false
    );
  });

  it("requires at least one field in updateMonitorSchema", () => {
    assert.equal(updateMonitorSchema.safeParse({}).success, false);
    assert.equal(
      updateMonitorSchema.safeParse({ intervalSec: 60 }).success,
      true
    );
  });

  it("validates testMonitorUrlSchema", () => {
    const res = testMonitorUrlSchema.safeParse({
      url: "https://example.com/ping",
      method: "HEAD",
    });
    assert.equal(res.success, true);
  });
});
