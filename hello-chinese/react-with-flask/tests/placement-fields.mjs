import assert from "node:assert/strict";
import { placementErrors, placementPayload, grades, programs, years } from "../src/site/placementFields.js";

const common = {
  parentName: "  Alex Lee ", email: "alex+hc@example.org", childName: " 李安 ", age: "2.5",
};
const returning = { ...common, familyType: "returning", program: "Step-In", math: false };
const firstVisit = {
  ...common, familyType: "new", school: "School", grade: "Pre-K", studiedChinese: true,
  chineseYears: "<1", math: true, mathGrade: "Kindergarten",
};
const issues = data => Object.keys(placementErrors(data, "en"));
assert.deepEqual(issues({}), ["parentName", "email", "childName", "age", "familyType", "math"]);
assert.deepEqual(issues({ ...common, familyType: "new", math: true }),
  ["school", "grade", "studiedChinese", "mathGrade"]);
assert.deepEqual(issues({ ...common, familyType: "returning", math: true }), ["program", "mathGrade"]);
assert.deepEqual(issues({ ...firstVisit, chineseYears: undefined }), ["chineseYears"]);
assert.deepEqual(issues({ ...firstVisit, mathGrade: undefined }), ["mathGrade"]);
assert.deepEqual(issues({ ...firstVisit, grade: undefined }), ["grade"]);
assert.deepEqual(issues({ ...returning, math: "no" }), ["math"]);
assert.deepEqual(issues({ ...firstVisit, studiedChinese: "yes" }), ["studiedChinese"]);
assert.deepEqual(issues({ ...firstVisit, school: "   ", grade: "K", mathGrade: "K" }), ["school", "grade", "mathGrade"]);
assert.ok(placementErrors({}, "zh").email.includes("邮箱"));

const changed = { ...firstVisit, ...returning };
assert.deepEqual(issues(changed), []);
assert.deepEqual(placementPayload(changed), {
  parentName: "Alex Lee", email: "alex+hc@example.org", childName: "李安", age: 2.5,
  familyType: "returning", program: "Step-In", math: false,
});
const switchedBack = { ...changed, familyType: "new", studiedChinese: false };
assert.deepEqual(issues(switchedBack), []);
assert.deepEqual(placementPayload(switchedBack), {
  parentName: "Alex Lee", email: "alex+hc@example.org", childName: "李安", age: 2.5,
  familyType: "new", school: "School", grade: "Pre-K", studiedChinese: false, math: false,
});
assert.equal(placementPayload(firstVisit).grade, "Pre-K");
assert.equal(placementPayload(firstVisit).mathGrade, "Kindergarten");
for (const [grade] of grades) assert.deepEqual(issues({ ...firstVisit, grade, mathGrade: grade }), []);
for (const program of programs) assert.deepEqual(issues({ ...returning, program }), []);
for (const [chineseYears] of years) assert.deepEqual(issues({ ...firstVisit, chineseYears }), []);
for (const email of ["wrong", "a@b", "a..b@example.org", "a@.org", "a@ex ample.org", "a@-bad.org"]) {
  assert.deepEqual(issues({ ...returning, email }), ["email"]);
}
for (const age of ["", "   ", "1.9", "NaN", 13.5]) assert.deepEqual(issues({ ...returning, age }), ["age"]);
for (const age of [2, 13]) assert.deepEqual(issues({ ...returning, age }), []);
console.log("PASS placement form fields, hidden answers, bilingual validation and payloads");
