const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  isPrivateOrReservedIp,
  validateMonitorUrl,
} = require("../Src/Utills/ssrfGuard.Util.js");

describe("SSRF Guard", () => {
  it("blocks private, loopback, link-local, CGNAT, and IPv4-mapped IPv6 addresses", () => {
    const blockedIps = [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.12.4",
      "192.168.1.100",
      "169.254.169.254",
      "0.0.0.0",
      "100.64.0.1",
      "::1",
      "fe80::1",
      "fc00::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "not-an-ip",
    ];

    for (const ip of blockedIps) {
      assert.equal(isPrivateOrReservedIp(ip), true, `Expected ${ip} to be blocked`);
    }
  });

  it("allows publicly routable IPv4 and IPv6 addresses", () => {
    const publicIps = ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:4700:4700::1111"];
    for (const ip of publicIps) {
      assert.equal(isPrivateOrReservedIp(ip), false, `Expected ${ip} to be allowed`);
    }
  });

  it("rejects non-http protocols, embedded credentials, and blocked hostnames", async () => {
    await assert.rejects(
      () => validateMonitorUrl("ftp://example.com/file"),
      /http:\/\/ and https:\/\//i
    );
    await assert.rejects(
      () => validateMonitorUrl("https://user:pass@example.com"),
      /embedded credentials/i
    );
    await assert.rejects(
      () => validateMonitorUrl("http://localhost:5000/api"),
      /not allowed/i
    );
    await assert.rejects(
      () => validateMonitorUrl("http://metadata.google.internal/computeMetadata/v1/"),
      /not allowed/i
    );
    await assert.rejects(
      () => validateMonitorUrl("http://127.0.0.1:8080/health"),
      /Private or reserved IP/i
    );
    await assert.rejects(
      () => validateMonitorUrl("http://[::1]:3000"),
      /Private or reserved IP/i
    );
  });

  it("rejects domains resolving to private IPs (DNS rebinding guard)", async () => {
    await assert.rejects(
      () =>
        validateMonitorUrl("https://sneaky.example.com/health", {
          lookupFn: async () => [{ address: "10.0.0.42", family: 4 }],
        }),
      /private or reserved IP/i
    );
  });

  it("allows domains resolving strictly to public IPs", async () => {
    const res = await validateMonitorUrl("https://api.example.com/health", {
      lookupFn: async () => [{ address: "93.184.216.34", family: 4 }],
    });
    assert.equal(res.hostname, "api.example.com");
    assert.deepEqual(res.addresses, ["93.184.216.34"]);
  });
});
