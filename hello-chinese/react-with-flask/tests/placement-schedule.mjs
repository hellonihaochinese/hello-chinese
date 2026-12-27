import assert from "node:assert/strict";
import { upcomingSessions, selectedSession, sessionLabel } from "../src/site/placementSchedule.js";

const before = Date.parse("2027-01-10T13:59:59Z");
const sessions = upcomingSessions(before);
assert.deepEqual(sessions.map(s => s.date + "T" + s.slot), [
  "2027-01-10T09:00", "2027-01-10T10:00", "2027-01-10T11:00",
  "2027-01-17T09:00", "2027-01-17T10:00",
]);
assert.equal(sessionLabel(sessions[2], "en"), "Sunday, Jan 10 · 11:00 AM–12:00 PM");
assert.equal(sessionLabel(sessions[1], "en", false), "Jan 10 · 10:00–11:00 AM");
assert.match(sessionLabel(sessions[4], "zh"), /17 日（周日）/);
for (const flag of ["false", "0", "OFF", " no "]) assert.deepEqual(upcomingSessions(before, flag), []);
for (const [i, s] of sessions.entries()) {
  const params = new URLSearchParams({date: s.date, slot: s.slot});
  assert.equal(selectedSession(params, sessions), s);
  const remaining = upcomingSessions(s.start);
  assert.deepEqual(remaining, sessions.slice(i + 1));
  assert.equal(selectedSession(params, remaining), undefined);
}
assert.equal(upcomingSessions(Date.parse("2027-01-17T15:00:00Z")).length, 0);
for (const params of ["", "date=2027-01-17&slot=11:00", "date=2027-01-10", "slot=09:00"]) {
  assert.equal(selectedSession(new URLSearchParams(params), sessions), undefined);
}
console.log("Spring placement schedule, URL, closing times and switch passed.");
