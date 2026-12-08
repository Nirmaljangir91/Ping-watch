const { z } = require("zod");

const objectIdString = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid monitor ID format");

const baseStatusPageFields = {
  title: z
    .string()
    .trim()
    .min(1, "Status page title is required")
    .max(100, "Title must be at most 100 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(60, "Slug must be at most 60 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
  description: z
    .string()
    .trim()
    .max(500, "Description must be at most 500 characters"),
  monitors: z
    .array(objectIdString)
    .max(50, "At most 50 monitors can be attached")
    .transform((ids) => [...new Set(ids)]),
  isPublic: z.boolean(),
};

const createStatusPageSchema = z
  .object({
    title: baseStatusPageFields.title,
    slug: baseStatusPageFields.slug,
    description: baseStatusPageFields.description.default(""),
    monitors: baseStatusPageFields.monitors.default([]),
    isPublic: baseStatusPageFields.isPublic.default(true),
  })
  .strict();

const updateStatusPageSchema = z
  .object(baseStatusPageFields)
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided to update"
  );

module.exports = {
  createStatusPageSchema,
  updateStatusPageSchema,
};
