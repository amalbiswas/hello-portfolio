import assert from "node:assert/strict";
import { test } from "node:test";
import { CLOSE, OPEN, TRADES } from "./config.ts";
import { balance, book, callMessage, dayPlan, finish, freeHours, isFree, sampleVisits, startsIn, wakeUpCalls, type Request, type Visit } from "./logic.ts";

const TODAY = "2027-01-31";
const ac = TRADES[0];
const makeup = TRADES.find((t) => t.id === "makeup")!;
const want = (more: Partial<Request> = {}): Request => ({ customer: "Meera", phone: "", area: "Salt Lake", date: "2027-02-01", hour: 10, price: 600, service: ac.services[0], repeat: "remind", ...more });
const kinds = (visits: Visit[], today: string) => wakeUpCalls(visits, today).map((c) => c.kind);

test("every trade has a usable set of services and samples that don't overlap", () => {
  assert.equal(new Set(TRADES.map((t) => t.id)).size, TRADES.length);
  for (const trade of TRADES) {
    assert.ok(trade.services.length >= 3, trade.id);
    for (const s of trade.services) assert.ok(s.hours <= CLOSE - OPEN && (s.every === 0 || 12 % s.every === 0), `${trade.id}: ${s.name}`);
    for (const today of [TODAY, "2028-02-29", "2026-12-31"]) {
      const visits = sampleVisits(trade, today);
      for (const v of visits) assert.ok(isFree(visits, v.date, v.hour, v.hours, v.id), `${trade.id}: ${v.customer} on ${v.date}`);
      const found = kinds(visits, today);
      assert.ok(found.includes("Visit missed") && found.includes("Money to collect"), trade.id);
      assert.equal(found.includes("Service due"), trade.services.some((s) => s.every > 0), trade.id);
      assert.equal(found.includes("Plan ending"), (trade.services.find((s) => s.every)?.every ?? 12) < 12, trade.id);
      assert.equal(found.includes("Advance not paid"), trade.advance > 0, trade.id);
    }
  }
});

test("the sample day always has a visit still to come, or one to finish", () => {
  for (const trade of TRADES) for (let now = 0; now < 24; now++) {
    const visits = sampleVisits(trade, TODAY, now);
    for (const v of visits) assert.ok(isFree(visits, v.date, v.hour, v.hours, v.id), `${trade.id} at ${now}: ${v.customer}`);
    const next = visits.find((v) => v.date === TODAY && !v.done)!;
    assert.ok(next.hour > now || now >= CLOSE - trade.services[0].hours, `${trade.id} at ${now}`);
  }
});

test("the next visit says how soon it is", () => {
  const visit = { ...sampleVisits(ac, TODAY)[0], hour: 11, hours: 2 };
  const at = (hour: number, minute = 0) => startsIn(visit, hour * 60 + minute);
  assert.deepEqual([at(8, 40), at(9, 50), at(10, 20), at(10, 59), at(11), at(12, 59), at(13)], ["in about 2 hours", "in about 1 hour", "in 40 minutes", "in 1 minute", "now", "now", "was at 11:00 AM"]);
});

test("two visits can't overlap, and passed hours can't be booked", () => {
  const visits = book([], want({ service: ac.services[1] }), ac, TODAY, 9)!;
  assert.equal(book(visits, want({ hour: 11 }), ac, TODAY, 9), null);
  assert.equal(book(visits, want({ hour: 9, service: ac.services[1] }), ac, TODAY, 9), null);
  assert.equal(book(visits, want({ hour: 12 }), ac, TODAY, 9)?.length, 2);
  assert.equal(book([], want({ date: TODAY, hour: 9 }), ac, TODAY, 9), null);
  assert.equal(book([], want({ date: "2027-01-30" }), ac, TODAY, 9), null);
  assert.equal(freeHours([], "2027-02-01", 4, TODAY, 9).at(-1), CLOSE - 4);
  assert.deepEqual(freeHours([], TODAY, 1, TODAY, 19), [20]);
});

test("the day shows visits and the free time around them", () => {
  const visits = book([], want(), ac, TODAY, 9)!;
  assert.deepEqual(dayPlan(visits, "2027-02-01", TODAY, 9), [{ from: OPEN, to: 10 }, visits[0], { from: 11, to: CLOSE }]);
  assert.deepEqual(dayPlan([], TODAY, TODAY, 15), [{ from: 16, to: CLOSE }]);
  assert.deepEqual(dayPlan([], "2027-01-30", TODAY, 15), []);
});

test("a regular service comes back once, until the next visit is booked", () => {
  const [visit] = book([], want(), ac, TODAY, 9)!;
  const done = [{ ...finish(visit, "Capacitor", 350), paid: 950 }];
  assert.deepEqual(kinds(done, "2027-05-24"), []);
  assert.deepEqual(wakeUpCalls(done, "2027-05-25").map((c) => [c.kind, c.amount]), [["Service due", 600]]);
  assert.deepEqual(kinds(book(done, want({ customer: "MEERA", date: "2027-06-02" }), ac, "2027-05-25", 9)!, "2027-05-25"), []);
  assert.deepEqual(kinds([{ ...done[0], every: 0 }], "2027-05-25"), []);
});

test("a yearly plan books every visit, charges once and asks to be renewed", () => {
  const busy = book([], want({ customer: "Imran", date: "2027-05-31" }), ac, TODAY, 9)!;
  const plan = book(busy, want({ date: "2027-01-31", hour: 10, price: 1800, repeat: "plan" }), ac, TODAY, 9)!.slice(1);
  assert.deepEqual(plan.map((v) => [v.date, v.hour, v.price]), [["2027-01-31", 10, 1800], ["2027-05-31", 11, 0], ["2027-09-30", 10, 0]]);
  const finished = plan.map((v) => ({ ...v, done: true, paid: v.price }));
  assert.deepEqual(kinds(finished, "2028-01-15"), []);
  const [call] = wakeUpCalls(finished, "2028-01-16");
  assert.deepEqual([call.kind, call.amount], ["Plan ending", 1800]);
  assert.match(callMessage(call, "Sample"), /Your yearly plan for AC service runs until 31\/01\/2028\. The next year is ₹1,800/);
});

test("advances, extra parts and the balance add up", () => {
  const [visit] = book([], want({ service: makeup.services[0], price: 15000 }), makeup, TODAY, 9)!;
  assert.equal(visit.advance, 4500);
  assert.deepEqual(wakeUpCalls([visit], TODAY).map((c) => [c.kind, c.amount]), [["Advance not paid", 4500]]);
  const done = finish({ ...visit, paid: 4500 }, "Extra lashes", 500);
  assert.equal(balance(done), 11000);
  assert.deepEqual(kinds([done], "2027-02-02"), ["Money to collect"]);
  assert.deepEqual(kinds([visit], "2027-02-02"), ["Visit missed"]);
});
