import assert from "node:assert/strict";
import { test } from "node:test";
import { addTicket, billFor, billsToday, canPay, clearTable, merge, minutesSince, nextBill, pick, putTicket, receive, sampleCafe, setQty, shareOpen, stateOf, ticketsAt, toCook, totalOf, totals, viewOf, type Ticket } from "./logic.ts";

const NOW = Date.parse("2027-01-01T05:05:00Z");
const cafe = sampleCafe(NOW);
const line = (price: number, qty = 1, id = 1) => ({ id, name: `Item ${id}`, price, qty });
const online: Ticket = { id: "x", table: 1, at: new Date(NOW).toISOString(), lines: [line(30)], note: "", state: "New", online: true };

test("each table shows what it needs", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((t) => stateOf(cafe, t)), ["Free", "Eating", "Cooking", "New order", "Free", "Wants the bill", "Free", "Cooking"]);
});

test("the bill adds GST in two halves and rounds to a rupee", () => {
  assert.deepEqual(totals([line(270)], true, false), { items: 270, service: 0, half: 6.75, round: 0.5, total: 284 });
  assert.deepEqual(totals([line(270)], false, false), { items: 270, service: 0, half: 0, round: 0, total: 270 });
  // 270 + 13.50 service = 283.50, and GST is on all of it.
  assert.deepEqual(totals([line(270)], true, true), { items: 270, service: 13.5, half: 7.09, round: 0.32, total: 298 });
  assert.deepEqual(totals([line(99.5, 3)], true, false), { items: 298.5, service: 0, half: 7.46, round: -0.42, total: 313 });
});

test("every part of the bill adds up to its total", () => {
  for (let price = 1; price < 400; price += 0.75) {
    const t = totals([line(price, 3)], true, true);
    assert.ok(Math.abs(t.items + t.service + t.half * 2 + t.round - t.total) < 0.001);
  }
});

test("the same item joins one line, unless its price changed", () => {
  assert.deepEqual(merge([line(30), line(30, 2), line(35)]).map((l) => [l.price, l.qty]), [[30, 3], [35, 1]]);
});

test("a price change or a sold-out mark affects new orders only", () => {
  const dearer = { ...cafe, menu: cafe.menu.map((i) => (i.id === 8 ? { ...i, price: 35 } : i)) };
  assert.equal(ticketsAt(dearer, 4)[0].lines.find((l) => l.id === 8)?.price, 30);
  assert.equal(pick(dearer.menu, { 8: 1 })[0].price, 35);
  assert.deepEqual(pick(cafe.menu, { 7: 1, 1: 0 }), []);
});

test("items added later reach the kitchen as a new ticket on the same bill", () => {
  const more = addTicket(cafe, 2, [line(40, 1, 4)], "", "Cooking", new Date(NOW).toISOString());
  assert.equal(ticketsAt(more, 2).length, 2);
  assert.deepEqual(toCook(more).map((t) => t.table), [3, 8, 2]);
  assert.equal(canPay(more, 2), false);
  assert.equal(new Set(more.tickets.map((t) => t.id)).size, more.tickets.length);
});

test("staff can change an item until it is ready", () => {
  const [cooking] = ticketsAt(cafe, 3);
  const fewer = setQty(cooking, cooking.lines[0], 0);
  assert.equal(fewer.lines.length, 1);
  assert.equal(stateOf(putTicket(cafe, setQty(fewer, fewer.lines[0], 0)), 3), "Free");
  const [ready] = ticketsAt(cafe, 2);
  assert.equal(setQty(ready, ready.lines[0], 0), ready);
});

test("paying files the bill and frees only that table", () => {
  const bill = billFor(cafe, 6, "UPI", new Date(NOW).toISOString());
  const after = clearTable({ ...cafe, service: [6, 2] }, bill);
  assert.equal(bill.no, 42);
  assert.equal(totalOf(bill), 326);
  assert.equal(stateOf(after, 6), "Free");
  assert.equal(stateOf(after, 2), "Eating");
  assert.deepEqual(after.service, [2]);
  assert.equal(nextBill(after), 43);
  assert.equal(billsToday(after, "2027-01-01")[0], bill);
  assert.equal(billsToday(after, "2027-01-02").length, 0);
  assert.equal(canPay(cafe, 1), false);
});

test("waiting phone orders follow the database, and an accepted one stays", () => {
  const got = receive(cafe, [online], [2]);
  assert.equal(stateOf(got, 1), "New order");
  assert.equal(stateOf(got, 2), "Wants the bill");
  const gone = receive(got, [], []);
  assert.deepEqual([stateOf(gone, 1), stateOf(gone, 2), stateOf(gone, 6)], ["Free", "Eating", "Wants the bill"]);
  const accepted = putTicket(got, { ...online, state: "Cooking" });
  assert.equal(stateOf(receive(accepted, [online], []), 1), "Cooking");
});

test("a customer's phone gets its own table only, without a waiting order", () => {
  const view = viewOf(cafe, 3);
  assert.deepEqual(view.tickets.map((t) => t.id), ["here-3"]);
  assert.deepEqual(Object.keys(view), ["tickets", "gst", "service", "paid"]);
  assert.equal(viewOf(cafe, 4).tickets.length, 0);
});

test("links close after a day, and waiting time never goes below zero", () => {
  const share = { staff: "s", seats: [], at: new Date(NOW).toISOString() };
  assert.equal(shareOpen({ ...cafe, share }, NOW + 23 * 3600_000), true);
  assert.equal(shareOpen({ ...cafe, share }, NOW + 24 * 3600_000), false);
  assert.equal(shareOpen(cafe, NOW), false);
  assert.equal(minutesSince(share.at, NOW - 5000), 0);
});
