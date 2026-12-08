const dns = require("dns").promises;
const ipaddr = require("ipaddr.js");
const ApiError = require("./ApiError.Util.js");

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".arpa"];

/**
 * Checks whether an IPv4 or IPv6 address belongs to a private, loopback,
 * link-local, multicast, or otherwise non-publicly-routable range.
 */
function isPrivateOrReservedIp(ip) {
  if (!ip || typeof ip !== "string") return true;

  let parsed;
  try {
    parsed = ipaddr.parse(ip);
  } catch {
    return true;
  }

  if (parsed.kind() === "ipv6" && parsed.isIPv4MappedAddress()) {
    parsed = parsed.toIPv4Address();
  }

  return parsed.range() !== "unicast";
}

function isBlockedHostname(hostname) {
  const lower = hostname.toLowerCase().replace(/\.+$/, "");
  if (!lower) return true;
  if (BLOCKED_HOSTNAMES.has(lower)) return true;
  return BLOCKED_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

/**
 * Validates that a user-supplied URL is HTTP/HTTPS, has no embedded credentials,
 * does not target blocked local/internal hostnames, and does not resolve to
 * private or reserved IP ranges (SSRF protection).
 */
async function validateMonitorUrl(rawUrl, options = {}) {
  const lookupFn = options.lookupFn || ((host) => dns.lookup(host, { all: true }));

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ApiError(400, "Invalid monitor URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ApiError(400, "Only http:// and https:// URLs are allowed.");
  }

  if (parsed.username || parsed.password) {
    throw new ApiError(400, "URLs with embedded credentials are not allowed.");
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isBlockedHostname(hostname)) {
    throw new ApiError(400, "Target hostname is not allowed.");
  }

  if (ipaddr.isValid(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new ApiError(400, "Private or reserved IP addresses are not allowed.");
    }
    return {
      url: parsed.toString(),
      hostname,
      addresses: [hostname],
    };
  }

  let records;
  try {
    records = await lookupFn(hostname);
  } catch {
    throw new ApiError(400, "Target hostname could not be resolved.");
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new ApiError(400, "Target hostname resolved to no IP addresses.");
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new ApiError(400, "Target hostname resolves to a private or reserved IP.");
    }
  }

  return {
    url: parsed.toString(),
    hostname,
    addresses: records.map((r) => r.address),
  };
}

module.exports = {
  isPrivateOrReservedIp,
  isBlockedHostname,
  validateMonitorUrl,
};
