const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
} = require("../Src/Validator/auth.Schema.js");

describe("Auth & Profile Zod Validators", () => {
  it("validates register and login payloads", () => {
    assert.equal(
      registerSchema.safeParse({
        name: "Alex Chen",
        email: "Alex@Example.com",
        password: "Password123",
      }).success,
      true
    );
    assert.equal(
      loginSchema.safeParse({
        email: "Alex@Example.com",
        password: "Password123",
      }).success,
      true
    );
  });

  it("validates updateProfileSchema and rejects short/empty/extra fields", () => {
    assert.equal(
      updateProfileSchema.safeParse({
        name: "Alex Chen",
        timezone: "Asia/Kolkata",
        dateFormat: "DD/MM/YYYY",
        language: "en-US",
        avatar: "data:image/png;base64,AAAA",
      }).success,
      true
    );
    assert.equal(updateProfileSchema.safeParse({}).success, false);
    assert.equal(
      updateProfileSchema.safeParse({ name: "A" }).success,
      false
    );
    assert.equal(
      updateProfileSchema.safeParse({ avatar: "http://127.0.0.1/evil.png" }).success,
      false
    );
    assert.equal(
      updateProfileSchema.safeParse({ name: "Alex", role: "admin" }).success,
      false
    );
  });
});
