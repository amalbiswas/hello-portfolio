import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTime, timeInIndia } from "../../shared/format.ts";
import { upiLink } from "../../shared/upi.ts";
import { calendarFile, callIn, isFree, previousStatus, sampleVisits, slotState, token } from "./logic.ts";

const today = "2026-12-31";
const visits = sampleVisits(today);

test("taken and past slots can't be booked, but a no-show frees its slot", () => {
  assert.equal(isFree(visits, today, "14:00", today, "09:00"), false);
  assert.equal(isFree(visits, today, "11:30", today, "09:00"), true);
  assert.equal(isFree(visits, today, "15:00", today, "15:00"), false);
  assert.equal(isFree(visits, today, "15:30", today, "15:00"), true);
  assert.equal(isFree([], "2026-12-30", "15:00", today, "09:00"), false);
});

test("calling a patient in finishes the one before, even out of turn", () => {
  const day = visits.filter((v) => v.date === today);
  const names = (changed: typeof visits) => changed.map((v) => [v.name, v.status]);
  assert.deepEqual(names(callIn(day, day[2])), [["Rahul", "Completed"], ["Meera", "With dentist"]]);
  assert.deepEqual(names(callIn(day)), [["Rahul", "Completed"]]);
  assert.deepEqual(names(callIn(day.filter((v) => v.name !== "Rahul"), day[2])), [["Meera", "With dentist"]]);
});

test("a slot shows its patient, and a rebooked no-show slot shows the new one", () => {
  assert.equal(slotState(visits, today, "14:00", today, "09:00").visit?.name, "Joseph");
  assert.equal(slotState(visits, today, "11:30", today, "09:00").label, "Free");
  assert.equal(slotState(visits, today, "11:30", today, "13:00").label, "No-show");
  assert.equal(slotState(visits, today, "12:00", today, "13:00").label, "Past");
  const again = [...visits, { ...visits[4], id: 99, name: "New", time: "11:30" }];
  assert.equal(slotState(again, today, "11:30", today, "09:00").visit?.name, "New");
});

test("visits move back one step", () => {
  assert.equal(previousStatus("No-show"), "Booked");
  assert.equal(previousStatus("Completed"), "Arrived");
  assert.equal(previousStatus("Booked"), null);
});

test("times and payment links are formatted correctly", () => {
  assert.deepEqual(["10:30", "12:00", "17:30"].map(formatTime), ["10:30 AM", "12:00 PM", "5:30 PM"]);
  assert.equal(timeInIndia(new Date("2026-12-31T18:35:00Z")), "00:05");
  assert.equal(upiLink("a@example", "A & B", 500), "upi://pay?pa=a%40example&pn=A%20%26%20B&am=500.00&cu=INR");
});

test("a token follows the time, and the calendar file is in Indian time", () => {
  const visit = sampleVisits("2027-01-04")[2];
  assert.equal(token(visit.time), "D-03");
  assert.match(decodeURIComponent(calendarFile(visit, "Clinic")), /DTSTART:20270104T053000Z\r\nDTEND:20270104T060000Z/);
});
