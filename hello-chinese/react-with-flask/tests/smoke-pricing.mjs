// Run with node tests/smoke-pricing.mjs. No live orders or external requests.
import assert from "node:assert/strict";
import { householdQuote, paymentSchedule, priceQuote } from "../src/data/enrollment.js";

const entry = (planId, sundayCount) => ({ planId, sundayCount });
const installments = (total) =>
  paymentSchedule(total, new Date(2026, 11, 23)).installments.map((row) => row.amount);

assert.deepEqual([8, 10, 12].map((n) => priceQuote(1, n).total), [320, 360, 440]);
assert.equal(priceQuote(3, 7).total, 560); // A late start pays single rates, even for 14 tutoring hours.
const full = entry(5, 12);
const one = householdQuote([full]);
assert.equal(one.total, 1080);
assert.equal(one.savings, 120);
assert.equal(one.siblingDiscount, 0);
assert.deepEqual(installments(one.total), [360, 360, 360]);

const two = householdQuote([full, full]);
assert.equal(two.subtotal, 2160);
assert.equal(two.siblingDiscount, 30);
assert.equal(two.total, 2130);
assert.equal(two.packageSavings, 240);
assert.equal(two.savings, 270);
assert.deepEqual(installments(two.total), [710, 710, 710]);

const chinese = entry(1, 10);
assert.equal(householdQuote([chinese, chinese]).total, 690);
const mixed = householdQuote([full, chinese, entry(6, 8)]);
assert.deepEqual(mixed.rows.map((row) => row.subtotal), [1080, 360, 320]);
assert.equal(mixed.siblingDiscount, 60);
assert.equal(mixed.total, 1700);
assert.deepEqual(installments(mixed.total), [568, 566, 566]);
console.log("PASS tuition, packages, siblings, late enrollment and installments");
