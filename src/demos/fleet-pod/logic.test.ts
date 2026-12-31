import assert from "node:assert/strict";
import { test } from "node:test";
import { billMessage, deliver, deliveredAt, driverMessage, freightIn, linkOpen, problem, sampleSlip, sampleTrips, status, type Proof } from "./logic.ts";

const trips = sampleTrips("2026-12-31");
const [clean, short, waiting] = trips;
const proof: Proof = { at: "2026-12-31T20:00:00Z", received: 32, note: "", receiver: "Asha", signature: "", photo: "" };

test("only a complete delivery is ready to bill", () => {
  assert.deepEqual(trips.map(status), ["Ready to bill", "Needs a call", "Waiting for proof", "Waiting for proof", "Waiting for proof", "Billed"]);
  assert.equal(status(deliver(waiting, proof)), "Ready to bill");
  assert.equal(status(deliver(waiting, { ...proof, note: "Wet carton" })), "Needs a call");
  assert.equal(status({ ...short, settled: true }), "Ready to bill");
});

test("the first proof stays, and an impossible count is refused", () => {
  assert.equal(deliver(clean, proof), clean);
  assert.equal(deliver(waiting, { ...proof, received: 33 }), waiting);
  assert.equal(deliver(waiting, { ...proof, received: -1 }), waiting);
});

test("freight adds up by status", () => {
  assert.equal(freightIn(trips, "Ready to bill"), 18500);
  assert.equal(freightIn(trips, "Needs a call"), 22000);
  assert.equal(freightIn(trips, "Waiting for proof"), 82000);
});

test("a problem is described in packages", () => {
  assert.equal(problem(short, short.proof!), "2 of 60 short");
  assert.equal(problem(waiting, { ...proof, note: "Wet" }), "Damage reported");
  assert.equal(problem(waiting, proof), "");
});

test("a link closes after a day, or once the proof is in", () => {
  const shared = { ...waiting, token: "t", sharedAt: "2026-12-31T06:00:00Z" };
  assert.equal(linkOpen(shared, Date.parse("2027-01-01T05:59:00Z")), true);
  assert.equal(linkOpen(shared, Date.parse("2027-01-01T06:00:00Z")), false);
  assert.equal(linkOpen({ ...shared, proof }, Date.parse(shared.sharedAt)), false);
  assert.equal(linkOpen(waiting), false);
});

test("messages carry the facts, and never tell the driver the freight", () => {
  assert.match(billMessage(clean, clean.proof!, "Roadlines"), /received 48 of 48 packages\. Freight due: ₹18,500/);
  assert.match(billMessage(short, short.proof!, "Roadlines"), /58 of 60 packages and we have settled/);
  assert.doesNotMatch(driverMessage(clean, "Roadlines", "link"), /18,500/);
});

test("delivery time is shown in India's time", () => {
  assert.equal(deliveredAt(proof), "01/01/2027, 1:30 AM");
});

test("trip details can't break out of the sample slip", () => {
  assert.doesNotMatch(decodeURIComponent(sampleSlip({ ...clean, customer: "<script>x</script>" })), /<script>/);
});
