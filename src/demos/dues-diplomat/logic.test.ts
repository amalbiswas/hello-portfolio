import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "../../shared/format.ts";
import { LANGUAGES, TONES } from "./config.ts";
import { ageing, balance, dueOf, entry, habits, interest, legalRate, notCovered, outcome, rowsOf, sampleDesk, stateOf, todayList, type Bill, type Entry, type Firm } from "./logic.ts";
import { choices, readyMade, suggested, type Letter } from "./messages.ts";
import { answerFor, dateOf, draftFrom } from "./replies.ts";

const firm: Firm = { small: true, trader: false, udyamOn: "2024-01-01" };
const bill = (change: Partial<Bill> = {}): Bill => ({ id: 1, buyerId: 1, no: "B/1", amount: 1_000_000, delivered: "2026-01-01", days: 30, written: true, proof: "", log: [], ...change });
const line = (id: number, on: string, kind: Entry["kind"], rest: Partial<Entry> = {}): Entry => ({ id, on, kind, text: "", by: "", amount: 0, closed: "", ...rest });

test("the due date follows the agreement, but never past 45 days, and is 15 days without one", () => {
  const due = (change: Partial<Bill>) => dueOf(bill(change), firm).on;
  assert.equal(due({ days: 15 }), "2026-01-16");
  assert.equal(due({ days: 30 }), "2026-01-31");
  assert.equal(due({ days: 45 }), "2026-02-15");
  assert.equal(due({ days: 90 }), "2026-02-15");
  assert.equal(due({ days: 90, written: false }), "2026-01-16");
  assert.equal(dueOf(bill({ days: 90 }), { ...firm, trader: true }).on, "2026-04-01");
});

test("the law covers only small makers and service firms registered before the delivery", () => {
  assert.equal(notCovered(firm, bill()), "");
  for (const change of [{ small: false }, { trader: true }, { udyamOn: "" }, { udyamOn: "2026-01-02" }]) {
    assert.notEqual(notCovered({ ...firm, ...change }, bill()), "");
    assert.equal(interest(bill(), { ...firm, ...change }, "2026-12-31"), 0);
  }
});

test("a problem reported within 15 days stops the clock until it is settled", () => {
  const early = (closed: string) => bill({ log: [line(1, "2026-01-16", "problem", { closed })] });
  assert.equal(dueOf(early(""), firm).on, "");
  assert.equal(interest(early(""), firm, "2026-12-31"), 0);
  assert.equal(dueOf(early("2026-01-20"), firm).on, "2026-02-19");
  assert.equal(dueOf(bill({ log: [line(1, "2026-01-17", "problem")] }), firm).on, "2026-01-31");
});

test("interest is three times the Bank Rate, added monthly, and follows rate changes", () => {
  assert.equal(legalRate("2026-12-03"), 17.25);
  assert.equal(legalRate("2026-12-04"), 18.75);
  // Three full months at 18.75%.
  const late = bill({ delivered: "2026-12-01", days: 30 });
  assert.equal(interest(late, firm, "2026-12-31"), 0);
  assert.equal(interest(late, firm, "2027-03-31"), Math.round(1_000_000 * ((1 + 0.1875 / 12) ** 3 - 1)));
  // December 2026: 3 days at 17.25% and 28 at 18.75%.
  const across = bill({ delivered: "2026-10-31", days: 30 });
  assert.equal(interest(across, firm, "2026-12-31"), Math.round((1_000_000 * (3 * 17.25 + 28 * 18.75)) / 1200 / 31));
});

test("part payments lower the interest, and a full payment stops it", () => {
  const owes = { delivered: "2026-12-01", days: 30 };
  const half = bill({ ...owes, log: [line(1, "2026-12-31", "payment", { amount: 500_000 })] });
  assert.equal(balance(half), 500_000);
  assert.equal(interest(half, firm, "2027-01-31"), Math.round((500_000 * 18.75) / 1200));
  const full = bill({ ...owes, log: [line(1, "2027-01-31", "payment", { amount: 1_000_000 })] });
  assert.equal(interest(full, firm, "2027-06-30"), Math.round((1_000_000 * 18.75) / 1200));
});

test("promises are kept, broken, waiting or changed", () => {
  const promise = line(1, "2026-02-01", "promise", { by: "2026-02-10" });
  const result = (today: string, ...log: Entry[]) => outcome(bill({ log: [promise, ...log] }), promise, today);
  assert.equal(result("2026-02-10"), "waiting");
  assert.equal(result("2026-02-11"), "broken");
  assert.equal(result("2026-02-11", line(2, "2026-02-10", "payment", { amount: 1_000_000 })), "kept");
  assert.equal(result("2026-02-11", line(2, "2026-02-10", "payment", { amount: 1 })), "broken");
  assert.equal(result("2026-02-11", line(2, "2026-02-09", "promise", { by: "2026-02-20" })), "changed");
  const part = line(1, "2026-02-01", "promise", { by: "2026-02-10", amount: 1000 });
  assert.equal(outcome(bill({ log: [part, line(2, "2026-02-03", "payment", { amount: 1000 })] }), part, "2026-02-11"), "kept");
});

test("a promise and a problem pause reminders, and so does a message sent in the last three days", () => {
  const desk = (log: Entry[]) => ({ firm, buyers: [], bills: [bill({ log })] });
  const where = (today: string, ...log: Entry[]) => { const { act, wait } = todayList(desk(log), today); return act.length ? "act" : wait.length ? "wait" : "none"; };
  assert.equal(where("2026-01-27"), "none");
  assert.equal(where("2026-01-28"), "act");
  assert.equal(where("2026-02-10", line(1, "2026-02-01", "promise", { by: "2026-02-10" })), "wait");
  assert.equal(where("2026-02-11", line(1, "2026-02-01", "promise", { by: "2026-02-10" })), "act");
  assert.equal(where("2026-02-12", line(1, "2026-02-10", "sent")), "wait");
  assert.equal(where("2026-02-13", line(1, "2026-02-10", "sent")), "act");
  const again = stateOf(bill({ log: [line(1, "2026-02-01", "promise", { by: "2026-02-10" }), line(2, "2026-02-11", "time")] }), firm, "2026-02-12");
  assert.equal(again.kind, "broken");
  assert.equal(choices(again)[0], "Reply");
  const problem = stateOf(bill({ log: [line(1, "2026-02-10", "problem")] }), firm, "2026-03-20");
  assert.equal(problem.kind, "problem");
  assert.deepEqual(choices(problem), ["Reply"]);
});

test("broken promises come first, then the longest wait, then the largest amount", () => {
  const { act, wait } = todayList(sampleDesk("2026-12-31"), "2026-12-31");
  assert.deepEqual(act.map((r) => r.state.kind), ["broken", "late", "asked", "check", "problem", "soon"]);
  assert.deepEqual(wait.map((r) => r.state.kind), ["promised"]);
  const same = [bill({ id: 1, amount: 5 }), bill({ id: 2, amount: 9 }), bill({ id: 3, amount: 1, delivered: "2025-12-01" })];
  assert.deepEqual(todayList({ firm, buyers: [], bills: same }, "2026-03-01").act.map((r) => r.bill.id), [3, 2, 1]);
});

test("a buyer's record counts promises and the usual delay", () => {
  assert.deepEqual(habits(sampleDesk("2026-12-31"), 1, "2026-12-31"), { kept: 0, broken: 2, usual: 20 });
  assert.deepEqual(habits(sampleDesk("2026-12-31"), 4, "2026-12-31"), { kept: 1, broken: 0, usual: 5 });
  assert.equal(habits(sampleDesk("2026-12-31"), 5, "2026-12-31").usual, null);
});

const letter = (b: Bill, today: string, f = firm): Letter => ({ bill: b, firm: f, today, from: "My Firm", state: stateOf(b, f, today), buyer: { id: 1, name: "Buyer", contact: "Asha", phone: "", language: "English" } });

test("every ready-made message is complete in every language", () => {
  const desk = sampleDesk("2026-12-31");
  for (const b of [...desk.bills, bill({ log: [line(1, "2026-01-02", "promise", { by: "2026-01-05" })] })]) {
    const today = b.no === "B/1" ? "2026-01-10" : "2026-12-31";
    const l = letter(b, today, desk.firm);
    if (l.state.kind === "settled") continue;
    for (const choice of choices(l.state)) for (const language of LANGUAGES) {
      const text = readyMade(l, choice, language);
      assert.equal(text.split("\n").length, 3);
      assert.doesNotMatch(text, /\[|\]|undefined|\n\n/);
      assert.ok(text.includes(b.no), text);
    }
  }
});

test("firm wording waits for 15 days or a broken promise, and mentions the law only when it applies", () => {
  assert.deepEqual(choices(stateOf(bill(), firm, "2026-02-14")), ["Gentle", "Clear"]);
  assert.deepEqual(choices(stateOf(bill(), firm, "2026-02-15")), [...TONES]);
  assert.match(readyMade(letter(bill(), "2026-03-01"), "Firm", "English"), /law allows interest/);
  assert.doesNotMatch(readyMade(letter(bill(), "2026-03-01", { ...firm, trader: true }), "Firm", "English"), /law/);
});

test("the AI's wording is used only without figures, threats or false receipts", () => {
  const l = letter(bill({ log: [line(1, "2026-02-01", "promise", { by: "2026-02-10" })] }), "2026-02-05");
  assert.equal(suggested(l, "Thank you. We will check it.", "English"), "Hello Asha,\nThank you. We will check it.\nBill B/1, ₹10,00,000\nMy Firm");
  for (const bad of ["", "Pay 5000 now.", "Pay ५००० now.", "We will send a legal notice.", "हम कानूनी कदम उठाएंगे।", "আইনি ব্যবস্থা নেব।", "We have received the payment.", "See [LINK].", "By [PROMISED].", "See https://x.y", "x".repeat(401)]) assert.equal(suggested(l, bad, "English"), null, bad);
  assert.match(suggested(l, "Theek hai.", "Hindi") ?? "", /^Hello Asha/);
  assert.match(suggested(l, "ठीक है।", "Hindi") ?? "", /^नमस्ते/);
});

test("dates in replies are worked out by the app", () => {
  const today = "2026-12-31"; // a Thursday
  assert.equal(dateOf("tomorrow", 0, 0, today), "2027-01-01");
  assert.equal(dateOf("weekday", 5, 0, today), "2027-01-01");
  assert.equal(dateOf("weekday", 4, 0, today), "2027-01-07");
  assert.equal(dateOf("weekday", 7, 0, today), "2027-01-03");
  assert.equal(dateOf("date", 5, 0, today), "2027-01-05");
  assert.equal(dateOf("date", 31, 0, today), today);
  assert.equal(dateOf("date", 30, 0, "2027-01-31"), "2027-03-30");
  assert.equal(dateOf("date", 10, 2, today), "2027-02-10");
  assert.equal(dateOf("date", 31, 2, today), "");
  assert.equal(dateOf("month end", 0, 0, "2027-02-03"), "2027-02-28");
  assert.equal(dateOf("days", 10, 0, today), addDays(today, 10));
  assert.equal(dateOf("loose", 0, 0, today), "");
  assert.equal(dateOf("days", 9999, 0, today), "");
});

const answer = { kind: "promise", detail: "Will pay Friday", said: "Friday tak", when: "weekday", number: 5, month: 0, amount: "1", unit: "lakh", also: false, language: "Hindi", answer: "Dhanyavaad." };

test("the AI's reading becomes a draft, and made-up amounts are dropped", () => {
  const draft = draftFrom(answer, "Friday tak 1 lakh bhej dunga", "2026-12-31");
  assert.equal(draft.by, "2027-01-01");
  assert.equal(draft.amount, 100_000);
  assert.match(draft.checks[0], /They wrote "Friday tak"/);
  assert.equal(draftFrom(answer, "Friday tak bhej dunga", "2026-12-31").amount, 0);
  assert.equal(draftFrom({ ...answer, also: true }, "Friday tak 1 lakh", "2026-12-31").amount, 0);
  assert.equal(answerFor(draft, "promise"), "");
  assert.equal(answerFor(draft, "time"), "");
  assert.equal(answerFor({ ...draft, by: "" }, "time"), "Dhanyavaad.");
  assert.equal(answerFor({ ...draft, kind: "problem" }, "problem"), "Dhanyavaad.");
  assert.match(draftFrom({ ...answer, when: "loose", said: "jaldi" }, "jaldi", "2026-12-31").checks[0], /isn't an exact date/);
  for (const bad of [null, {}, { ...answer, kind: "refund" }, { ...answer, number: 1.5 }, { ...answer, unit: "toString" }]) assert.throws(() => draftFrom(bad, "x", "2026-12-31"));
});

test("a new entry gets the next number", () => {
  assert.equal(entry({ log: [line(4, "2026-01-01", "sent")] }, "2026-01-02", "note").id, 5);
});

test("what is late is split by days without losing any, and bills not yet due are left out", () => {
  const late = (id: number, days: number, amount: number) => bill({ id, amount, delivered: addDays("2026-06-30", -30 - days) });
  const { total, split } = ageing(rowsOf({ firm, buyers: [], bills: [late(1, 0, 1), late(2, 1, 20), late(3, 15, 300), late(4, 16, 4000), late(5, 30, 50_000), late(6, 31, 600_000)] }, "2026-06-30"));
  assert.equal(total, 654_320);
  assert.deepEqual(split.map(([, sum]) => sum), [600_000, 54_000, 320]);
});
