import assert from "node:assert/strict";
import { test } from "node:test";
import { addBooking, allFlats, answerPerson, approvalProblem, boardOf, calendar, countFlats, findFlats, flatsIn, monthGrid, ownerOf, receive, sampleComplex, setBooking, shareOpen, slotState, takenIn, unshare, waiting, type Booking, type Person } from "./logic.ts";

const TODAY = "2027-01-01", NOW = new Date("2027-01-01T05:05:00Z"); // 10:35 in India
const c = sampleComplex(TODAY);
const hall = c.facilities[0];
const state = (day: string, slot: number, of = c) => slotState(hall, takenIn(of.bookings), { facility: 1, day, slot }, NOW);
const want = (facility: number, day: string, slot: number, title = "") => ({ id: "x", facility, day, slot, person: title ? "" : "here-1", title });

test("a slot is free, held, booked or over", () => {
  assert.deepEqual([0, 1, 2].map((s) => state("2027-01-02", s)), ["Booked", "Held", "Free"]);
  assert.deepEqual([0, 1].map((s) => state(TODAY, s)), ["Over", "Free"]);
});

test("a slot goes to one booking only", () => {
  const first = addBooking(c, want(1, "2027-01-02", 2), NOW)!;
  assert.equal(addBooking(first, want(1, "2027-01-02", 2), NOW), null);
  assert.equal(addBooking(c, want(1, "2027-01-02", 1), NOW), null);
  assert.equal(addBooking(c, want(1, "2027-01-02", 9), NOW), null);
  assert.equal(addBooking(c, want(1, TODAY, 0), NOW), null);
  assert.equal(addBooking(c, want(99, TODAY, 1), NOW), null);
});

test("a paid facility is held, a free one and an event are booked at once", () => {
  assert.equal(addBooking(c, want(1, "2027-01-04", 0), NOW)!.bookings.at(-1)!.state, "Held");
  assert.equal(addBooking(c, want(3, "2027-01-04", 0), NOW)!.bookings.at(-1)!.state, "Booked");
  assert.equal(addBooking(c, want(1, "2027-01-04", 0, "Music evening"), NOW)!.bookings.at(-1)!.state, "Booked");
});

test("an event blocks its facility, and can't be put over a booking", () => {
  assert.equal(state("2027-01-10", 0), "Booked");
  assert.equal(addBooking(c, want(1, "2027-01-02", 0, "Music evening"), NOW), null);
});

test("a refused payment frees the slot and stays visible to the resident", () => {
  const refused = setBooking(c, "here-b2", { state: "Refused" });
  assert.equal(state("2027-01-02", 1, refused), "Free");
  assert.equal(refused.bookings.length, c.bookings.length);
  assert.equal(setBooking(c, "here-b2", null).bookings.length, c.bookings.length - 1);
});

test("flats are numbered and counted", () => {
  assert.deepEqual(flatsIn({ kind: "Block", code: "C", floors: 2, perFloor: 2 }), ["C-101", "C-102", "C-201", "C-202"]);
  const flats = allFlats(c.towers);
  assert.equal(flats.length, 32);
  assert.deepEqual((["Approved", "Waiting", "Empty"] as const).map((s) => countFlats(c, flats, s)), [26, 1, 5]);
});

test("each flat has one owner, and family needs an owner", () => {
  const add = (flat: string, role: Person["role"]): Person => ({ id: "n", name: "N", flat, role, state: "Waiting", listed: false, online: true });
  assert.match(approvalProblem(c, add("B-304", "Owner")), /already has an owner/);
  assert.equal(approvalProblem(c, add("B-304", "Family")), "");
  assert.match(approvalProblem(c, add("A-101", "Family")), /no approved owner/);
  assert.match(approvalProblem(c, add("Z-999", "Owner")), /no flat/);
  assert.equal(ownerOf(answerPerson(c, "here-4", true), "B-201")?.name, "Rahul");
  assert.equal(answerPerson(c, "here-4", false).people.some((p) => p.id === "here-4"), false);
});

test("everything that waits for management is counted", () => {
  assert.equal(waiting(c).payments.length, 1);
  assert.equal(waiting(c).people.length, 2);
});

test("the calendar is in order and never names a resident", () => {
  const entries = calendar(boardOf(c, "u"), takenIn(c.bookings));
  assert.deepEqual(entries.map((e) => e.day), entries.map((e) => e.day).toSorted());
  assert.equal(entries[0].title, "Community hall booked");
  const sent = JSON.stringify([boardOf(c, "u"), takenIn(c.bookings)]);
  for (const p of c.people) assert.ok(!sent.includes(`"${p.name}"`) && !sent.includes(p.id));
});

test("a month starts on Monday and has all its days", () => {
  const jan = monthGrid("2027-01");
  assert.equal(jan.indexOf("2027-01-01"), 4);
  assert.equal(jan.filter(Boolean).length, 31);
  assert.equal(monthGrid("2027-02").filter(Boolean).length, 28);
});

test("the guard finds a flat in any writing, or by name", () => {
  for (const typed of ["B-304", "b304", "B 304"]) assert.deepEqual(findFlats(c, typed), ["B-304"]);
  assert.deepEqual(findFlats(c, "priya"), ["B-304"]);
  assert.deepEqual(findFlats(c, "rahul"), []);
  assert.deepEqual(findFlats(c, "  "), []);
});

test("phone requests replace the earlier ones, and settle here when the link closes", () => {
  const p: Person = { id: "u1", name: "Lata", flat: "A-101", role: "Owner", state: "Approved", listed: false, online: true };
  const b: Booking = { id: "u2", facility: 3, day: "2027-01-03", slot: 0, person: "u1", title: "", state: "Booked", paid: false, online: true };
  const once = receive(c, [p, { ...p, id: "u3", state: "Waiting" }], [b]);
  assert.equal(receive(once, [p], [b]).people.length, c.people.length + 1);
  const closed = unshare(once);
  assert.equal(closed.people.length, c.people.length + 1);
  assert.ok(closed.people.every((x) => !x.online) && closed.bookings.some((x) => x.id === "u2"));
  const share = { staff: "", guest: "", at: NOW.toISOString() };
  assert.equal(shareOpen({ ...c, share }, NOW.getTime() + 24 * 3600_000), false);
});
