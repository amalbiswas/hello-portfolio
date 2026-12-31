import assert from "node:assert/strict";
import { test } from "node:test";
import { askMessage, doubtsOf, fromReadings, holdUp, isGstin, isoDate, money, newBill, repairGstin, toCsv, type Bill, type Fields } from "./bills.ts";
import { sampleClients } from "./logic.ts";
import { drawBill, SAMPLES, SEEDS } from "./samples.ts";

const today = "2026-12-31";
const owner = { name: "Sharma Engineering", gstin: "19BBBBB1111B1ZK", period: "2026-12" };
const printed: Fields = { seller: "Sample Steel Works", gstin: "19AAKFS4821M1ZN", buyerGstin: owner.gstin, no: "SSW/214", date: "2026-12-05", taxable: "12800", cgst: "1152", sgst: "1152", igst: "", total: "15104" };
const bill = (fields: Partial<Fields> = {}, more: Partial<Bill> = {}): Bill => ({ ...newBill("b1", ""), state: "read", fields: { ...printed, ...fields }, ...more });
const marks = (b: Bill, others: Bill[] = []) => doubtsOf(b, owner, others, today).map((d) => d.field);
const answer = (change: Record<string, unknown> = {}) => ({ isBill: true, unclear: [], ...printed, date: "2026-12-05", taxable: "12,800.00", ...change });

test("a right bill has no doubts and can be approved", () => {
  assert.deepEqual(marks(bill()), []);
  assert.equal(holdUp(bill(), []), "");
});

test("a GSTIN must pass its own check character", () => {
  assert.ok(isGstin("19AAKFS4821M1ZN"));
  assert.ok(!isGstin("19AAKFS4812M1ZN"));
  assert.deepEqual(marks(bill({ gstin: "19AAKFS4812M1ZN" })), ["gstin"]);
});

test("look-alikes are corrected only when the result passes", () => {
  assert.equal(repairGstin("19AAKFS482IM1ZN"), "19AAKFS4821M1ZN");
  assert.equal(repairGstin("19 aakfs4821m12n"), "19AAKFS4821M1ZN");
  assert.equal(repairGstin("19AAKFS4822M12N"), "19AAKFS4822M12N");
});

test("two readings that disagree are marked", () => {
  const read = fromReadings([answer(), answer({ no: "SSW/244", total: "15104.00" })]);
  assert.deepEqual(read.unsure, ["no"]);
  assert.equal(read.fields.taxable, "12800");
  assert.deepEqual(marks(bill({}, read)), ["no"]);
});

test("what the AI calls unclear is marked, and a passing GSTIN settles two readings", () => {
  const read = fromReadings([answer({ gstin: "19AAKPS4821M1ZN", unclear: ["date", "nonsense"] }), answer()]);
  assert.deepEqual(read.unsure, ["date"]);
  assert.equal(read.fields.gstin, "19AAKFS4821M1ZN");
  assert.equal(read.readAs, "19AAKPS4821M1ZN");
});

test("an odd AI answer is refused, and odd fields become empty", () => {
  for (const odd of [null, [], [answer()], ["x", "y"], [{}, {}]]) assert.throws(() => fromReadings(odd));
  assert.equal(fromReadings([answer({ no: 7 }), answer({ no: 7 })]).fields.no, "");
});

test("amounts and dates are read the Indian way", () => {
  assert.equal(money("₹1,15,104.50"), 115104.5);
  assert.equal(money("Rs. 500/-"), 500);
  assert.ok(Number.isNaN(money("five")));
  assert.equal(isoDate("7/12/26"), "2026-12-07");
  assert.equal(isoDate("2026-02-30"), "");
  assert.equal(isoDate("soon"), "");
});

test("totals may be rounded to a rupee and no further", () => {
  assert.deepEqual(marks(bill({ total: "15105" })), []);
  assert.deepEqual(marks(bill({ total: "15106" })), ["total"]);
  assert.deepEqual(marks(bill({ cgst: "1150", sgst: "1154" })), ["sgst"]);
});

test("a bill of supply without GST is fine", () => {
  assert.deepEqual(marks(bill({ taxable: "2650", cgst: "", sgst: "", total: "2650" })), []);
});

test("another firm's bill, a repeat and a future date are caught", () => {
  assert.match(doubtsOf(bill({ buyerGstin: "19AHZPD6643B1Z3" }), owner, [], today)[0].why, /another GSTIN/);
  assert.deepEqual(marks(bill(), [bill({ no: "ssw / 214" }, { id: "b2" })]), ["no"]);
  assert.deepEqual(marks(bill(), [bill()]), []);
  assert.deepEqual(marks(bill({ date: "2027-01-02" })), ["date"]);
});

test("another month is only a reminder", () => {
  const old = bill({ date: "2026-11-05" });
  const doubts = doubtsOf(old, owner, [], today);
  assert.equal(doubts[0].minor, true);
  assert.equal(holdUp(old, doubts), "");
  assert.equal(askMessage(owner.name, "Firm", old, doubts, "x"), "");
});

test("a bill with a doubt needs a note, and an empty one can't be approved at all", () => {
  const wrong = bill({ total: "16000" });
  assert.match(holdUp(wrong, doubtsOf(wrong, owner, [], today)), /write why/);
  const noted = { ...wrong, note: "Freight added by hand" };
  assert.equal(holdUp(noted, doubtsOf(noted, owner, [], today)), "");
  assert.match(holdUp({ ...newBill("x", ""), note: "ok" }, []), /Fill in/);
});

test("the message names the bill only by what was read for sure", () => {
  const ask = (b: Bill) => askMessage(owner.name, "Sample & Associates", b, doubtsOf(b, owner, [], today), "https://x.in");
  assert.equal(ask(bill({ gstin: "19AAKFS48" })), "Hello Sharma Engineering, this is Sample & Associates. About bill SSW/214 from Sample Steel Works: the seller's GSTIN isn't clear. Please send a clearer photo here: https://x.in");
  assert.match(ask(bill({ no: "SS 4" }, { unsure: ["no"] })), /About the bill dated 05\/12\/2026 from Sample Steel Works: the bill number isn't clear/);
  assert.match(ask(bill({}, { isBill: false })), /About the photo you sent.*tax bill/);
});

test("the Excel file keeps zeros, sorts by date and runs nothing", () => {
  const csv = toCsv([bill({ no: "0048213", seller: '=HYPERLINK("x")', date: "2026-12-21" }), bill({ no: "12/26" })]).split("\r\n");
  assert.ok(csv[1].startsWith('"05/12/2026","=""12/26"""'));
  assert.ok(csv[2].includes('"=""0048213"""'));
  assert.ok(csv[2].includes('"=""=HYPERLINK(""""x"""")"""'));
  assert.ok(csv[1].includes(",12800.00,1152.00,1152.00,0.00,15104.00,"));
});

test("the made-up bills are right, apart from what they are meant to show", () => {
  const seen = SAMPLES.map(({ sample }) => marks(bill(drawBill(sample, owner).fields)));
  assert.deepEqual(seen.slice(0, 3), [[], [], ["buyerGstin"]]);
  const seeds = SEEDS["Sharma Engineering"](owner);
  assert.deepEqual(seeds.map((s) => marks(s, seeds)), [["no"], [], ["total"]]);
  for (const c of sampleClients(today)) {
    assert.ok(isGstin(c.gstin), c.gstin);
    for (const { bill: b } of c.uploads) if (b?.state === "approved") assert.deepEqual(doubtsOf(b, c, [], today), []);
  }
});
