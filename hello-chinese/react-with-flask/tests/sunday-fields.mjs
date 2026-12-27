import assert from "node:assert/strict";
import { parentWarning, studentWarning, ageFromDOB } from "../src/data/enrollment.js";

const parent = { name: " 陈 O’Neil ", email: "Family+spring@sub.example.org", phone: "+1 (202) 555-0100" };
assert.equal(parentWarning(parent), null);
for (const field of ["name", "email", "phone"]) {
  assert.equal(parentWarning({ ...parent, [field]: "  " }), "warnParentFields");
}
for (const email of ["invalid-email", "@domain.com", "a@b", "a..b@example.com", "a@-b.org", "x".repeat(65) + "@example.org"]) {
  assert.equal(parentWarning({ ...parent, email }), "warnParentEmail");
}

for (const phone of ["abc", "123", "1234567890123456"]) {
  assert.equal(parentWarning({ ...parent, phone }), "warnParentPhone");
}
const child = { name: "陈 O’Neil", grade: "三年级", dob: "2018-12-27" };
const check = (values = {}, planId = 1) =>
  studentWarning({ student: { ...child, ...values }, planId }, "2026-12-27");
assert.equal(check(), null);
assert.equal(check({ grade: "  " }), "warnStudentFields");
assert.equal(check({ name: "  " }), "warnStudentFields");
assert.equal(check({ dob: "2026-12-28" }), "warnDob");
assert.equal(check({ dob: "2019-02-29" }), "warnDob");
assert.equal(check({ dob: "2020-02-29" }), null);
for (const planId of [4, 5, 6]) {
  assert.equal(check({ grade: "5th" }, planId), "warnStudentFields");
  assert.equal(check({ grade: "Grade 5" }, planId), null);
}
assert.equal(ageFromDOB(child.dob, new Date("2026-12-27T04:59:59Z")), 7);
assert.equal(ageFromDOB(child.dob, new Date("2026-12-27T05:00:00Z")), 8);
console.log("PASS Sunday parent contact, student fields, grades and Eastern birth dates");
