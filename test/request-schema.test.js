const test = require("node:test");
const assert = require("node:assert/strict");
const { requestSchema, statusSchema } = require("../request-schema");

const validRequest = {
  requestType: "خرید ارز",
  currency: "دلار آمریکا (USD)",
  amount: "500",
  contactMethod: "تلفن",
  contact: "+989121234567",
  note: "",
  consent: true
};

test("accepts a valid request and normalizes amount", () => {
  const result = requestSchema.parse(validRequest);
  assert.equal(result.amount, 500);
  assert.equal(result.consent, true);
});

test("rejects request without explicit consent", () => {
  assert.equal(requestSchema.safeParse({ ...validRequest, consent: false }).success, false);
});

test("rejects unsupported currency and extra fields", () => {
  assert.equal(requestSchema.safeParse({ ...validRequest, currency: "BTC" }).success, false);
  assert.equal(requestSchema.safeParse({ ...validRequest, isAdmin: true }).success, false);
});

test("rejects invalid amount and oversized note", () => {
  assert.equal(requestSchema.safeParse({ ...validRequest, amount: 0 }).success, false);
  assert.equal(requestSchema.safeParse({ ...validRequest, amount: "NaN" }).success, false);
  assert.equal(requestSchema.safeParse({ ...validRequest, note: "x".repeat(501) }).success, false);
});

test("accepts only known request statuses", () => {
  assert.equal(statusSchema.safeParse({ status: "در حال بررسی" }).success, true);
  assert.equal(statusSchema.safeParse({ status: "پرداخت شد" }).success, false);
});
