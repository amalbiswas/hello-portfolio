import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, bill, isAnswered, freeBay, nextStage, readyMessage, sampleJobs, serviceDue, serviceMessage, serviceStatus } from "./logic.ts";

const today = "2026-12-31";
const jobs = sampleJobs(today);
const [checkIn, sent, inBay, ready, overdue, soon, later] = jobs;

test("GST is split in two equal halves", () => {
  assert.deepEqual(bill([{ price: 3500 }, { price: 5200 }]), { subtotal: 8700, cgst: 783, sgst: 783, total: 10266 });
  assert.deepEqual(bill([]), { subtotal: 0, cgst: 0, sgst: 0, total: 0 });
});

test("only the first answer that fits the estimate counts", () => {
  const answered = answer(sent, [true, false, true, false]);
  assert.deepEqual(answered.items.map((i) => i.approved), [true, false, true, false]);
  assert.equal(answer(answered, [true, true, true, true]), answered);
  assert.equal(answer(sent, [true]), sent);
  assert.equal(answer(checkIn, []), checkIn);
  assert.equal(isAnswered(checkIn), false);
});

test("a car moves on only when its step is finished", () => {
  assert.equal(nextStage(checkIn), null);
  assert.equal(nextStage(sent), null);
  assert.equal(nextStage(answer(sent, [true, false, false, false])), "In Bay");
  assert.equal(nextStage(answer(sent, [false, false, false, false])), "Ready");
  assert.equal(nextStage(inBay), "Ready");
  assert.equal(nextStage(ready), null);
  assert.equal(nextStage({ ...ready, paid: true }), "Handed over");
  assert.equal(nextStage(overdue), null);
});

test("service falls due six months after handover", () => {
  assert.equal(serviceDue({ ...later, handedOver: "2026-08-31" }), "2027-02-28");
  assert.deepEqual([overdue, soon, later].map((j) => serviceStatus(j, today)), ["Overdue", "Due soon", "Later"]);
});

test("messages list approved work and mention what was deferred", () => {
  const text = readyMessage({ ...inBay, stage: "Ready" }, "Garage", "upi://x");
  assert.match(text, /Clutch plate set/);
  assert.doesNotMatch(text, /AC gas/);
  assert.match(text, /₹9,204/);
  assert.match(serviceMessage(overdue, "Garage"), /59,200 km\. Last time you deferred: Front brake pads\./);
});

test("a new car gets the lowest free bay", () => {
  const jobs = sampleJobs("2027-01-10");
  assert.equal(freeBay(jobs), 5);
  assert.equal(freeBay(jobs.map((j) => (j.bay === 2 ? { ...j, bay: 0 } : j))), 2);
  assert.equal(freeBay([...jobs, { ...jobs[0], bay: 5 }, { ...jobs[0], bay: 6 }]), 0);
});
