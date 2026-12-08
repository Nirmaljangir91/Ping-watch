const { z } = require("zod");

const ALLOWED_INTERVALS = [60, 300, 600, 1800];
const ALLOWED_METHODS = ["GET", "HEAD", "POST", "PUT"];

const headerPairSchema = z
  .object({
    key: z.string().trim().min(1, "Header key is required").max(100),
    value: z.string().trim().max(500),
  })
  .strict();

const urlField = z
  .string()
  .trim()
  .url("Enter a valid URL")
  .refine(
    (value) => /^https?:\/\//i.test(value),
    "URL must start with http:// or https://"
  );

const baseMonitorFields = {
  name: z
    .string()
    .trim()
    .min(1, "Monitor name is required")
    .max(100, "Monitor name must be at most 100 characters"),
  url: urlField,
  method: z.enum(ALLOWED_METHODS),
  intervalSec: z
    .number()
    .int()
    .refine(
      (v) => ALLOWED_INTERVALS.includes(v),
      "Interval must be 60, 300, 600, or 1800 seconds"
    ),
  timeoutMs: z
    .number()
    .int()
    .min(3000, "Timeout must be at least 3000ms")
    .max(30000, "Timeout must be at most 30000ms"),
  expectedStatusCodes: z
    .array(z.number().int().min(100).max(599))
    .min(1, "At least one expected status code is required")
    .max(10),
  headers: z.array(headerPairSchema).max(10),
  keyword: z
    .string()
    .trim()
    .max(200, "Keyword must be at most 200 characters")
    .nullable()
    .transform((v) => (v === "" ? null : v)),
  failureThreshold: z.number().int().min(1).max(10),
  tags: z.array(z.string().trim().min(1).max(32)).max(10),
};

const createMonitorSchema = z
  .object({
    name: baseMonitorFields.name,
    url: baseMonitorFields.url,
    method: baseMonitorFields.method.default("GET"),
    intervalSec: baseMonitorFields.intervalSec.default(300),
    timeoutMs: baseMonitorFields.timeoutMs.default(10000),
    expectedStatusCodes: baseMonitorFields.expectedStatusCodes.default([200]),
    headers: baseMonitorFields.headers.default([]),
    keyword: baseMonitorFields.keyword.optional().default(null),
    failureThreshold: baseMonitorFields.failureThreshold.default(2),
    tags: baseMonitorFields.tags.default([]),
  })
  .strict();

const updateMonitorSchema = z
  .object(baseMonitorFields)
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided to update"
  );

const testMonitorUrlSchema = z
  .object({
    url: baseMonitorFields.url,
    method: baseMonitorFields.method.default("GET"),
    timeoutMs: baseMonitorFields.timeoutMs.default(10000),
    expectedStatusCodes: baseMonitorFields.expectedStatusCodes.default([200]),
    headers: baseMonitorFields.headers.default([]),
    keyword: baseMonitorFields.keyword.optional().default(null),
  })
  .strict();

module.exports = {
  createMonitorSchema,
  updateMonitorSchema,
  testMonitorUrlSchema,
  ALLOWED_INTERVALS,
  ALLOWED_METHODS,
};
