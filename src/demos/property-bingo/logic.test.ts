import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { addDays } from "../../shared/format.ts";
import { closeDeal, customersFor, forCustomer, linkOpen, matchesFor, matchPlace, money, priceOf, sameArea, sampleDesk, shortlistMessage, sizeOf, staleMessage, suggestions, takeAnswers, todos, visitMessage, type Customer, type Needs } from "./logic.ts";
import { draftFrom, NO_NEEDS } from "./needs.ts";

const TODAY = "2027-01-31";
const desk = sampleDesk(TODAY);
const [nisha, rohan, imran, farah, tara] = desk.customers;
const titles = (customer: Customer) => matchesFor(customer, desk.places).map((m) => `${m.place.title} ${m.ticks}/${m.cells.length}`);
const wants = (needs: Partial<Needs>): Needs => ({ ...NO_NEEDS, ...needs });
const place = desk.places[0];

test("the sample customer sees the ranked places from the design", () => {
  assert.deepEqual(titles(nisha).slice(0, 3), ["Lake View flat 7/7", "Park Side flat 6/7", "Garden Court flat 6/7"]);
  assert.deepEqual(matchesFor(nisha, desk.places)[1].cells.filter((c) => !c.ok), [{ label: "₹2,000 over budget", ok: false }]);
  assert.deepEqual(matchesFor(nisha, desk.places)[2].cells.filter((c) => !c.ok), [{ label: "No parking", ok: false }]);
  assert.deepEqual(titles(farah), ["Market Street shop 6/6"]);
});

test("a place that can't suit is never offered", () => {
  assert.equal(matchPlace(wants({ deal: "Sale" }), place), null);
  assert.equal(matchPlace(wants({ kind: "Shop" }), place), null);
  assert.equal(matchPlace(wants({}), { ...place, open: false }), null);
  assert.equal(matchPlace(wants({ kind: "House" }), place)?.cells[1].ok, false);
  // 24,000 is exactly 10% over 21,819 rounded up, and just past it below that.
  assert.equal(matchPlace(wants({ budget: 21819 }), place)?.cells[1].ok, false);
  assert.equal(matchPlace(wants({ budget: 21800 }), place), null);
  assert.equal(matchPlace(wants({ budget: 24000 }), place)?.cells[1].ok, true);
  assert.equal(matchPlace(wants({}), place)?.cells.length, 1);
});

test("areas match by whole words", () => {
  assert.ok(sameArea("salt-lake", "Salt Lake Sector 2"));
  assert.ok(!sameArea("Salt", "Saltora"));
  assert.ok(!sameArea("", "Garia"));
  assert.ok(sameArea("गरिया", "गरिया"));
});

test("a refused place goes last, and isn't offered back to the same customer", () => {
  const no = { ...nisha, answers: { 1: "Too costly" as const } };
  assert.equal(matchesFor(no, desk.places).at(-1)?.place.id, 1);
  assert.ok(customersFor(place, [nisha]).length === 1 && customersFor(place, [no]).length === 0);
  assert.equal(customersFor(place, [{ ...nisha, done: true }]).length, 0);
});

test("a no leads to a suggestion, and using or ignoring it clears it", () => {
  const says = (answers: Customer["answers"], needs: Partial<Needs> = {}) => ({ ...nisha, answers, needs: { ...nisha.needs, ...needs } });
  const text = (c: Customer) => suggestions(c, desk.places).map((s) => s.text);
  const costly = says({ 1: "Too costly" });
  assert.deepEqual(text(costly), ["Lower the budget to ₹21,500"]);
  assert.deepEqual(text({ ...costly, needs: suggestions(costly, desk.places)[0].needs }), []);
  assert.deepEqual(text({ ...costly, ignored: ["Lower the budget to ₹21,500"] }), []);
  const small = says({ 1: "Too small" });
  assert.deepEqual(text(small), ["Look for 3 BHK or more"]);
  assert.deepEqual(text({ ...small, needs: suggestions(small, desk.places)[0].needs }), []);
  assert.deepEqual(text({ ...farah, answers: { 8: "Too small" } }), ["Look for 400 sq ft or more"]);
  assert.deepEqual(text(says({ 1: "Wrong area" }, { areas: ["Salt Lake", "New Town"] })), ["Look only in New Town"]);
  assert.deepEqual(text(says({ 1: "Wrong area" })), []);
  assert.deepEqual(text(says({ 1: "Other reason", 2: "Liked" })), []);
});

test("the day's list has visits, likes, money and places to confirm", () => {
  assert.deepEqual(todos(desk, TODAY).map((t) => t.kind), ["visit", "liked", "due", "stale", "stale"]);
  assert.deepEqual(todos(desk, addDays(TODAY, 1)).flatMap((t) => (t.kind === "visit" ? [t.late] : [])), [true]);
  assert.equal(todos({ ...desk, places: [{ ...place, confirmedOn: addDays(TODAY, -13) }], customers: [], dues: [] }, TODAY).length, 0);
  assert.equal(todos({ ...desk, places: [{ ...place, confirmedOn: addDays(TODAY, -14) }], customers: [], dues: [] }, TODAY).length, 1);
});

test("closing a deal takes the place off, finishes the customer and adds what each side owes", () => {
  const after = closeDeal(desk, nisha, place, { owner: 0, customer: 24000, due: TODAY });
  assert.deepEqual(after.dues.slice(3).map((d) => [d.id, d.from, d.amount]), [[4, "Customer", 24000]]);
  assert.ok(!after.places[0].open && after.customers[0].done && !after.customers[1].done);
  assert.equal(todos(after, TODAY).filter((t) => t.kind === "due").length, 2);
});

test("answers from the customer's phone are added once, and the later link wins", () => {
  const linked = { ...tara, links: [{ token: "a", sharedAt: "" }, { token: "b", sharedAt: "" }] };
  const came = [{ token: "b", answers: { 7: "Liked" as const } }, { token: "a", answers: { 7: "Too costly" as const } }];
  const first = takeAnswers([linked, imran], came);
  assert.deepEqual(first.news, [{ name: "Tara", placeId: 7, answer: "Liked" }]);
  assert.equal(first.customers[1], imran);
  assert.equal(takeAnswers(first.customers, came).news.length, 0);
  assert.ok(linkOpen({ sharedAt: new Date(Date.now() - 23 * 3_600_000).toISOString() }) && !linkOpen({ sharedAt: new Date(Date.now() - 24 * 3_600_000).toISOString() }));
});

test("nothing a customer is sent gives the owner away", () => {
  const secret = { ...place, owner: "OWNERNAME", ownerPhone: "919876543210", address: "SECRETSTREET" };
  const match = matchPlace(nisha.needs, secret)!;
  const shared = forCustomer(match);
  const sent = JSON.stringify(shared) + shortlistMessage(nisha, [shared], "https://x", "Firm") + visitMessage(rohan, rohan.visits[0], secret, "Firm");
  assert.doesNotMatch(sent, /OWNERNAME|9876543210|SECRETSTREET/);
  assert.deepEqual(Object.keys(shared).toSorted(), ["area", "details", "id", "misses", "photo", "price", "title"]);
  assert.match(staleMessage(secret, "Firm"), /OWNERNAME.*Lake View flat still available at ₹24,000 a month/);
});

test("prices read the way brokers say them", () => {
  assert.deepEqual([24000, 7800000, 12000000, 10000000, 4212345].map(money), ["₹24,000", "₹78 lakh", "₹1.2 crore", "₹1 crore", "₹42,12,345"]);
  assert.equal(priceOf(place), "₹24,000 a month");
  assert.equal(sizeOf(place), "2 BHK flat, 950 sq ft");
  assert.equal(sizeOf(desk.places[7]), "Shop, 300 sq ft");
});

const read = { deal: "Rent", kind: "Flat", bhk: [2], areas: ["Salt Lake"], must: ["Lift", "Swimming pool"], amount: "25", unit: "thousand", sqft: "", name: "Anjali", phone: "", note: "" };

test("the AI's answer is checked against the message", () => {
  const message = "2 bhk rent salt lake max 25k lift. Anjali";
  assert.deepEqual(draftFrom(read, message), { name: "Anjali", phone: "", note: "", checks: [], needs: { deal: "Rent", kind: "Flat", bhk: [2], sqft: 0, areas: ["Salt Lake"], budget: 25000, must: ["Lift"] } });
  assert.equal(draftFrom({ ...read, deal: "Buy", amount: "1.2", unit: "crore" }, "1.2 cr Salt Lake")?.needs.budget, 12000000);
  assert.equal(draftFrom({ ...read, amount: "30000", unit: "rupees" }, "30,000 Salt Lake")?.checks.length, 0);
  assert.equal(draftFrom({ ...read }, "२५ हजार Salt Lake")?.checks.length, 0);
  assert.deepEqual(draftFrom({ ...read, amount: "35" }, message)?.checks, ["The budget isn't written in these figures."]);
  assert.deepEqual(draftFrom({ ...read, deal: "Unclear", amount: "", areas: [] }, "2 bhk")?.checks, ["The message doesn't say rent or buy.", "No clear budget in the message.", "No area in the message."]);
  assert.deepEqual(draftFrom({ ...read, amount: "25", unit: "lakh" }, message)?.checks, ["The budget looks unusual for a rent."]);
  assert.deepEqual(draftFrom({ ...read, areas: ["Garia"] }, message)?.checks, ["Check the spelling of Garia."]);
  assert.equal(draftFrom({ ...read, phone: "9876543210" }, message)?.phone, "");
  assert.equal(draftFrom({ ...read, phone: "9876543210" }, `${message} 98765 43210`)?.phone, "9876543210");
  assert.equal(draftFrom({ ...read, kind: "Unclear", bhk: [], areas: [], amount: "" }, "Happy new year"), null);
  assert.throws(() => draftFrom({ ...read, unit: "dollars" }, message));
});

test("every sample place has its picture", () => {
  for (const { photo } of desk.places) assert.ok(existsSync(`public${photo}`), photo);
});
