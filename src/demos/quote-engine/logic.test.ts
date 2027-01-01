import assert from "node:assert/strict";
import { test } from "node:test";
import { blankQuote, isGstin, nextNumber, quoteMessage, sampleDesk, sampleQuote, totals, validUntil } from "./logic.ts";

const quote = sampleQuote("2026-12-31");
const item = quote.items[0];

test("GST splits within a state and combines between states", () => {
  assert.deepEqual(totals(quote), {
    subtotal: 40000, total: 47200,
    taxes: [{ label: "CGST 9%", amount: 3600 }, { label: "SGST 9%", amount: 3600 }],
  });
  assert.deepEqual(totals({ ...quote, interState: true }).taxes, [{ label: "IGST 18%", amount: 7200 }]);
});

test("the total always equals the lines shown above it", () => {
  const t = totals({ ...quote, items: [{ ...item, qty: "3", rate: "33.35" }, { ...item, qty: "0.1", rate: "0.7" }] });
  assert.equal(t.subtotal, 100.12);
  assert.deepEqual(t.taxes.map((x) => x.amount), [9.01, 9.01]);
  assert.equal(t.total, 118.14);
});

test("blank, negative and nonsense numbers count as nothing", () => {
  for (const qty of ["", "-5", "abc", "Infinity"]) assert.equal(totals({ ...quote, items: [{ ...item, qty }] }).total, 0);
  assert.equal(totals(blankQuote("2026-12-31")).total, 0);
});

test("validity crosses the year end and survives silly input", () => {
  assert.equal(validUntil(quote), "15/01/2027");
  assert.equal(validUntil({ ...quote, validDays: "" }), "31/12/2026");
  assert.equal(validUntil({ ...quote, validDays: "1e99" }), "31/12/2027");
});

test("the message carries the total and GSTINs are checked", () => {
  assert.match(quoteMessage(quote, "Sample Precision Works"), /\*Total: ₹47,200\*/);
  assert.ok(isGstin("19BBBBB1111B1Z6"));
  assert.ok(!isGstin("19BBBBB1111B1"));
});

test("a new quotation takes the number after the highest one", () => {
  const { quotes } = sampleDesk("2026-12-31");
  assert.equal(nextNumber(quotes), "QT-0108");
  assert.equal(nextNumber(quotes.toReversed()), "QT-0108");
  assert.equal(nextNumber([{ ...quote, number: "QT-0999" }]), "QT-1000");
  assert.equal(nextNumber([]), "QT-0101");
});
