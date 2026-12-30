import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTime, timeInIndia } from "../../shared/format.ts";
import { upiLink } from "../../shared/upi.ts";
import { isFree, nextStatus, previousStatus, sampleVisits } from "./logic.ts";

const today = "2026-12-31";
const visits = sampleVisits(today);

test("taken and past slots can't be booked, but a no-show frees its slot", () => {
  assert.equal(isFree(visits, today, "14:00", today, "09:00"), false);
  assert.equal(isFree(visits, today, "11:30", today, "09:00"), true);
  assert.equal(isFree(visits, today, "15:00", today, "15:00"), false);
  assert.equal(isFree(visits, today, "15:30", today, "15:00"), true);
  assert.equal(isFree([], "2026-12-30", "15:00", today, "09:00"), false);
});

test("visits move forward and back one step", () => {
  assert.equal(nextStatus("Booked"), "Arrived");
  assert.equal(nextStatus("Completed"), null);
  assert.equal(nextStatus("No-show"), null);
  assert.equal(previousStatus("No-show"), "Booked");
  assert.equal(previousStatus("Booked"), null);
});

test("times and payment links are formatted correctly", () => {
  assert.deepEqual(["10:30", "12:00", "17:30"].map(formatTime), ["10:30 AM", "12:00 PM", "5:30 PM"]);
  assert.equal(timeInIndia(new Date("2026-12-31T18:35:00Z")), "00:05");
  assert.equal(upiLink("a@example", "A & B", 500), "upi://pay?pa=a%40example&pn=A%20%26%20B&am=500.00&cu=INR");
});
