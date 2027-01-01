import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonths } from "../../shared/format.ts";
import { book, daysLeft, dues, feeReminder, freeTrainers, planDays, sampleGym, settle, slotProblem, standing, unsettle } from "./logic.ts";

const today = "2026-12-31";
const now = "09:30";
const gym = sampleGym(today);
const member = (id: number, from = gym) => from.members.find((m) => m.id === id)!;

test("months end on a real date", () => {
  assert.equal(addMonths("2026-12-31", 1), "2027-01-31");
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2026-11-30", 3), "2027-02-28");
  assert.equal(addMonths("2028-02-29", 12), "2029-02-28");
});

test("members are overdue, due soon or paid", () => {
  assert.deepEqual([1, 2, 3, 7].map((id) => standing(member(id), today)), ["Overdue", "Due soon", "Paid", "Due soon"]);
  assert.equal(standing({ ...member(1), paidUntil: today }, today), "Due soon");
});

test("one payment clears the membership and trainer fees", () => {
  assert.equal(dues(gym, member(7), today).total, 1500);
  const after = settle(gym, 7, today);
  assert.equal(dues(after, member(7, after), today).total, 0);
  assert.equal(member(7, after).paidUntil, "2027-02-05");
  assert.deepEqual(after.payments.at(-1), { id: 5, memberId: 7, date: today, amount: 1500, purpose: "monthly membership and 1 trainer session" });
  assert.equal(settle(after, 7, today), after);
});

test("undoing a payment keeps what happened after it", () => {
  const later = book(settle(gym, 7, today), { memberId: 5, date: "2027-01-01", time: "19:00", trainerId: null }, today, now)!;
  const back = unsettle(later, gym, 7);
  assert.deepEqual(back, { ...gym, bookings: [...gym.bookings, later.bookings.at(-1)!] });
});

test("days left count down to zero, then below", () => {
  assert.deepEqual([1, 2, 3].map((id) => daysLeft(member(id), today)), [-9, 3, 18]);
  assert.equal(daysLeft({ ...member(1), paidUntil: today }, today), 0);
});

test("an overdue plan restarts today, and paying only for a trainer doesn't extend a plan", () => {
  assert.equal(member(1, settle(gym, 1, today)).paidUntil, "2027-01-31");
  assert.equal(member(3, settle(gym, 3, today)).paidUntil, member(3).paidUntil);
});

test("closed, past, repeated and full slots can't be booked", () => {
  const day = "2027-01-01";
  assert.equal(slotProblem(gym, 5, day, "10:00", today, now), "Closed");
  assert.equal(slotProblem(gym, 5, today, "09:00", today, now), "Over");
  assert.equal(slotProblem(gym, 1, day, "07:00", today, now), "You're booked");
  const full = book(gym, { memberId: 5, date: day, time: "07:00", trainerId: null }, today, now)!;
  assert.equal(slotProblem(full, 8, day, "07:00", today, now), "Full");
  assert.equal(book(full, { memberId: 8, date: day, time: "07:00", trainerId: null }, today, now), null);
});

test("a trainer takes one member at a time, in their own hours", () => {
  const day = "2027-01-01";
  assert.deepEqual(freeTrainers(gym, day, "07:00").map((t) => t.id), [3]);
  assert.equal(book(gym, { memberId: 5, date: day, time: "07:00", trainerId: 1 }, today, now), null);
  assert.equal(book(gym, { memberId: 5, date: day, time: "19:00", trainerId: 1 }, today, now), null);
  assert.equal(book(gym, { memberId: 5, date: day, time: "19:00", trainerId: 2 }, today, now)!.bookings.at(-1)!.fee, 350);
});

test("the fee reminder says what is owed and since when", () => {
  assert.match(feeReminder(gym, member(1), "Sample Gym", today), /₹1,200 is due for your monthly membership\. It ran out on 22\/12\/2026\./);
});

test("the pass counts the days of the current plan, never below none or above all", () => {
  const monthly = { ...gym.members[0], plan: "Monthly" as const };
  assert.deepEqual(planDays({ ...monthly, paidUntil: "2027-01-10" }, today), { all: 31, used: 31 - daysLeft({ ...monthly, paidUntil: "2027-01-10" }, today) });
  assert.deepEqual(planDays({ ...monthly, paidUntil: "2026-11-30" }, today), { all: 31, used: 31 });
  assert.equal(planDays({ ...monthly, paidUntil: "2027-06-30" }, today).used, 0);
});
