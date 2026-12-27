// Run with node tests/season-boundaries.mjs from react-with-flask.
// Fixed instants flank the actual start times and Washington calendar dates.
import assert from "node:assert/strict";
import {
  TERMS, eventRsvpPayload, festivalOpen, eligibleSundays, minimumDatesFor,
  paymentSchedule, schoolDate, sundayEnrollmentOpen, validateDateSelectionInfo,
} from "../src/data/enrollment.js";
import { upcomingSessions } from "../src/site/placementSchedule.js";

const term = TERMS[0];
const placementEnd = Date.parse("2027-01-17T15:00:00Z");
const festivalEnd = Date.parse("2027-02-08T05:00:00Z");
const springEnd = Date.parse("2027-05-24T04:00:00Z");
const attending = { responded: true, attending: true, adults: "2", children: "1" };

for (const zone of ["Asia/Shanghai", "America/New_York", "America/Los_Angeles"]) {
  process.env.TZ = zone;
  assert.deepEqual(upcomingSessions(placementEnd - 1, "true").map(s => s.slot), ["10:00"]);
  assert.equal(upcomingSessions(placementEnd, "true").length, 0);
  assert.equal(upcomingSessions(placementEnd - 1, "off").length, 0);

  assert.equal(festivalOpen(new Date(festivalEnd - 1)), true);
  assert.equal(festivalOpen(new Date(festivalEnd)), false);
  assert.equal(eventRsvpPayload(attending, new Date(festivalEnd - 1)).total, 3);
  assert.equal(eventRsvpPayload(attending, new Date(festivalEnd)).total, 0);

  // The last January installment is still available until midnight in DC.
  assert.equal(paymentSchedule(360, new Date("2027-02-01T04:59:59Z")).count, 3);
  assert.equal(paymentSchedule(360, new Date("2027-02-01T05:00:00Z")).count, 2);

  const last = new Date(springEnd - 1);
  const closed = new Date(springEnd);
  assert.equal(schoolDate(last), "2027-05-23");
  assert.equal(schoolDate(closed), "2027-05-24");
  assert.equal(sundayEnrollmentOpen(last), true);
  assert.equal(sundayEnrollmentOpen(closed), false);
  assert.equal(minimumDatesFor(term, last), 1);
  assert.equal(validateDateSelectionInfo(["2027-05-23"], term, last), null);
  assert.equal(validateDateSelectionInfo(["2027-05-23"], term, closed).code, "dateUnavailable");
  assert.equal(eligibleSundays(term, closed).length, 0);
  console.log("PASS Washington enrollment and event cutoffs from " + zone);
}
