import assert from "node:assert/strict";
import { test } from "node:test";
import { chaseMessage, dueDate, missingDocs, nextGstDue, periodLabel, sampleClients, statusOf, workingPeriod } from "./logic.ts";

const today = "2026-12-31";
const [sharma] = sampleClients(today);

test("due dates fall on the 11th and 20th of the next month, across the year end", () => {
  assert.equal(dueDate("GSTR-1", "2026-12"), "2027-01-11");
  assert.equal(dueDate("GSTR-3B", "2026-12"), "2027-01-20");
});

test("the countdown finds the next date", () => {
  assert.deepEqual(nextGstDue(today), { filing: "GSTR-1", date: "2027-01-11", days: 11 });
  assert.deepEqual(nextGstDue("2026-12-11"), { filing: "GSTR-1", date: "2026-12-11", days: 0 });
  assert.equal(nextGstDue("2026-12-12").filing, "GSTR-3B");
});

test("the working period follows the filing calendar", () => {
  assert.equal(workingPeriod(today), "2026-12");
  assert.equal(workingPeriod("2027-01-05"), "2026-12");
  assert.equal(periodLabel("2026-12"), "Dec 2026");
});

test("status moves from pending to overdue, received and filed", () => {
  assert.equal(statusOf(sharma, today), "Pending");
  assert.equal(statusOf(sharma, "2027-01-20"), "Pending");
  assert.equal(statusOf(sharma, "2027-01-21"), "Overdue");
  const uploads = [...sharma.uploads, ...missingDocs(sharma).map((doc) => ({ doc, file: "a.pdf", size: 1, at: "" }))];
  assert.equal(statusOf({ ...sharma, uploads }, "2027-01-21"), "Received");
  assert.equal(statusOf({ ...sharma, filed: true }, "2027-01-21"), "Filed");
});

test("the reminder names only the missing papers", () => {
  const text = chaseMessage(sharma, "Sample & Associates", "https://example.com");
  assert.match(text, /need: Sales Invoices, Bank Statement\. The due date is 20\/01\/2027/);
  assert.doesNotMatch(text, /Purchase Register/);
});

test("sample ids are unique", () => {
  const ids = sampleClients(today).map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
});
