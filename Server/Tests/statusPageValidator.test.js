const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  createStatusPageSchema,
  updateStatusPageSchema,
} = require("../Src/Validator/statusPage.Schema.js");

describe("StatusPage Zod Validators", () => {
  it("validates and normalizes a valid createStatusPage payload", () => {
    const id = "507f1f77bcf86cd799439011";
    const parsed = createStatusPageSchema.parse({
      title: "  Acme Status  ",
      slug: "Acme-Cloud",
      monitors: [id, id],
    });

    assert.equal(parsed.title, "Acme Status");
    assert.equal(parsed.slug, "acme-cloud");
    assert.deepEqual(parsed.monitors, [id]);
    assert.equal(parsed.isPublic, true);
    assert.equal(parsed.description, "");
  });

  it("rejects invalid slugs, invalid ObjectIds, and unknown fields", () => {
    assert.equal(
      createStatusPageSchema.safeParse({
        title: "Status",
        slug: "bad slug!",
      }).success,
      false
    );
    assert.equal(
      createStatusPageSchema.safeParse({
        title: "Status",
        slug: "valid-slug",
        monitors: ["not-an-object-id"],
      }).success,
      false
    );
    assert.equal(
      createStatusPageSchema.safeParse({
        title: "Status",
        slug: "valid-slug",
        extra: true,
      }).success,
      false
    );
  });

  it("requires at least one field on updateStatusPageSchema", () => {
    assert.equal(updateStatusPageSchema.safeParse({}).success, false);
    assert.equal(
      updateStatusPageSchema.safeParse({ isPublic: false }).success,
      true
    );
  });
});
