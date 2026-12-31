import assert from "node:assert/strict";
import { test } from "node:test";
import { quoteFromEnquiry } from "./enquiry.ts";

const nobody = { client: "", company: "", phone: "", gstin: "", delivery: "", asked: [] };
const flange = { thing: "flanges", closest: 1, spec: "", description: "flange", qty: "100", unit: "Nos", check: "" };
const read = (answer: unknown, message: string) => quoteFromEnquiry(answer, message, "2026-12-31", "19AAAAA0000A1Z5");
const check = (item: object, message: string) => read({ ...nobody, items: [{ ...flange, ...item }] }, message)!.items[0].check!;

test("a saved part brings its own rate and needs no check", () => {
  const [item] = read({ ...nobody, items: [flange] }, "need 100 flange")!.items;
  assert.deepEqual([item.rate, item.hsn, item.qty, item.check], ["400", "7307", "100", ""]);
});

test("anything doubtful is marked", () => {
  const [bolt] = read({ ...nobody, items: [{ ...flange, closest: 0, description: "Hex bolt" }] }, "100 bolts")!.items;
  assert.equal(bolt.rate, "");
  assert.match(bolt.check!, /saved parts/);
  assert.match(check({ qty: "" }, "need flanges"), /quantity/);
  assert.match(check({ qty: "24" }, "2 dozen flange"), /doesn't say 24/);
  assert.match(check({ qty: "10" }, "100 flange"), /doesn't say 10/);
  assert.match(check({ unit: "Kg" }, "100 kg flange"), /per Nos/);
  assert.match(check({ closest: 99 }, "100 flange"), /saved parts/);
  assert.equal(check({ check: "size not given", closest: 0 }, "100 flange"), "Size not given. Not in your saved parts, so add a rate.");
  assert.match(check({ thing: "flange gasket" }, "100 flange gasket"), /saved parts/);
  assert.match(check({ spec: "SS 316" }, "100 SS 316 flange"), /Asked for SS 316.*add a rate/);
  assert.match(check({ spec: "3 inch" }, "100 flange 3 inch"), /Asked for 3 inch/);
  assert.equal(check({ spec: '4", SS304' }, '100 flange 4" SS304'), "");
  assert.equal(check({ qty: "1200" }, "1,200 flange."), "");
});

test("a phone number or GSTIN is used only when it is valid and in the message", () => {
  const answer = { ...nobody, phone: "+91 90000 00001", gstin: "27CCCCC2222C1Z7", items: [flange] };
  const quote = read(answer, "100 flange, call 9000000001, GST 27ccccc2222c1z7")!;
  assert.deepEqual([quote.phone, quote.gstin, quote.interState], ["9000000001", "27CCCCC2222C1Z7", true]);
  const invented = read(answer, "100 flange")!;
  assert.deepEqual([invented.phone, invented.gstin, invented.interState], ["", "", false]);
});

test("no order gives no quotation, and a broken answer is refused", () => {
  assert.equal(read({ ...nobody, asked: ["price list"], items: [] }, "Good morning, send price list"), null);
  for (const bad of [null, {}, { ...nobody, asked: ["100 flange", "5 bolts"], items: [flange] }, { ...nobody, items: [{ qty: 5 }] }]) assert.throws(() => read(bad, "x"));
});
