import assert from "node:assert/strict";
import { test } from "node:test";
import { STAGES, startingPapers } from "./config.ts";
import * as logic from "./logic.ts";
import { sampleOrders } from "./sampleData.ts";

const order: logic.Order = {
  id: "ORD-1",
  mode: "manufacturer",
  buyer: "Sample Works",
  item: "Flanges",
  quantity: "200 pcs",
  poNumber: "",
  due: "2027-01-04",
  stage: "Packed",
  papers: startingPapers("manufacturer"),
};
const allReady = { ...order, papers: order.papers.map((p) => ({ ...p, state: "Ready" as const })) };

test("an order is late only after its due date and before dispatch", () => {
  assert.equal(logic.isLate(order, "2027-01-04"), false);
  assert.equal(logic.isLate(order, "2027-01-05"), true);
  assert.equal(logic.isLate({ ...order, stage: "Dispatched" }, "2027-01-05"), false);
  assert.equal(logic.isLate({ ...order, stage: "Delivered" }, "2027-01-05"), false);
});

test("today follows Indian time, not UTC", () => {
  assert.equal(logic.todayInIndia(new Date("2026-12-31T18:29:00Z")), "2026-12-31");
  assert.equal(logic.todayInIndia(new Date("2026-12-31T18:30:00Z")), "2027-01-01");
});

test("dates show as DD/MM/YYYY and roll over years", () => {
  assert.equal(logic.formatDate("2027-01-04"), "04/01/2027");
  assert.equal(logic.addDays("2026-12-31", 1), "2027-01-01");
});

test("dispatch with missing papers needs a reason", () => {
  assert.equal(logic.missingPapers(order).length, 5);
  assert.equal(logic.moveTo(order, "Dispatched"), null);
  assert.equal(logic.moveTo(order, "Dispatched", "   "), null);
  assert.equal(logic.moveTo(order, "Dispatched", " Buyer agreed ")?.dispatchReason, "Buyer agreed");
  assert.equal(logic.moveTo(allReady, "Dispatched")?.stage, "Dispatched");
});

test("skipping past dispatch does not skip the paper check", () => {
  assert.equal(logic.moveTo(order, "Delivered"), null);
});

test("stepping back before dispatch clears the old reason", () => {
  const sent = logic.moveTo(order, "Dispatched", "Buyer agreed")!;
  assert.equal(logic.moveTo(sent, "Delivered")?.dispatchReason, "Buyer agreed");
  assert.equal(logic.moveTo(sent, "Packed")?.dispatchReason, undefined);
});

test("a stage from the other business type is refused", () => {
  assert.equal(logic.moveTo(order, "Picking"), null);
});

test("the buyer never sees internal details", () => {
  const sent = logic.moveTo(order, "Dispatched", "Secret reason")!;
  const seen = JSON.stringify(logic.buyerView(sent));
  assert.ok(!seen.includes("Secret reason"));
  assert.ok(!seen.includes("Test certificate"), "missing papers are not listed");
  assert.ok(!seen.includes("Sample Works"));
  assert.equal(logic.buyerView(allReady).readyPapers.length, 7);
});

test("samples are valid, separate and never stale", () => {
  const orders = sampleOrders("2026-12-31");
  assert.deepEqual(logic.parseSaved(JSON.stringify(orders)), orders);
  assert.ok(STAGES.wholesaler.length && orders.wholesaler.every((o) => o.mode === "wholesaler"));
  const ids = [...orders.manufacturer, ...orders.wholesaler].map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(orders.manufacturer.some((o) => logic.isLate(o, "2026-12-31")));
});

test("damaged saved data is rejected", () => {
  const good = sampleOrders("2026-12-31");
  const change = (extra: object) =>
    JSON.stringify({ ...good, manufacturer: [{ ...good.manufacturer[0], ...extra }] });
  for (const bad of [null, "", "{", "null", "[]", "{}", change({ stage: "Lost" }), change({ due: "2027-02-31" }), change({ papers: [{}] }), change({ buyer: 5 })]) {
    assert.equal(logic.parseSaved(bad), null, String(bad));
  }
});

test("new order numbers follow the highest one", () => {
  assert.equal(logic.nextId([{ ...order, id: "ORD-1042" }, { ...order, id: "ORD-1040" }]), "ORD-1043");
});

test("the board shows every order once, and packed orders split by missing papers", () => {
  const packed = { ...order, stage: "Packed" as const };
  const all = logic.lanes([{ ...packed, id: "late", due: "2027-01-09" }, { ...packed, id: "soon", due: "2027-01-02" }], "manufacturer");
  assert.equal(all.length, STAGES.manufacturer.length + 1);
  const papers = logic.missingPapers(packed).length > 0;
  assert.deepEqual(all.filter((l) => l.orders.length).map((l) => [l.held, l.orders.map((o) => o.id)]), [[papers, ["soon", "late"]]]);
  const sample = sampleOrders("2026-12-31").manufacturer;
  assert.equal(logic.lanes(sample, "manufacturer").flatMap((l) => l.orders).length, sample.length);
});
