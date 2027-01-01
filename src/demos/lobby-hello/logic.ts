import { addDays, formatTime, timeInIndia, todayInIndia } from "../../shared/format.ts";
import { LINK_HOURS, PATTERNS } from "./config.ts";

export type Tower = { kind: "Tower" | "Block"; code: string; floors: number; perFloor: number };
/** `online` means the person asked to join, or booked, from their own phone. */
export type Person = { id: string; name: string; flat: string; role: "Owner" | "Family"; state: "Waiting" | "Approved"; /** Neighbours may contact them. */ listed: boolean; online: boolean };
export type Facility = { id: number; name: string; price: number; slots: [string, string][] };
export type Slot = { facility: number; day: string; slot: number };
/** A title makes it an event by management, which has no person. */
export type Booking = Slot & { id: string; person: string; title: string; state: "Held" | "Booked" | "Refused"; /** The resident says the money is sent. */ paid: boolean; online: boolean };
/** An event that needs no facility. */
export type Event = { id: number; title: string; day: string; time: string };
export type Notice = { id: number; title: string; text: string };
export type Provider = { id: number; name: string; job: string; hours: string };
/** What a resident's phone may know. No names, flats of others or phone numbers. */
export type Board = { towers: Tower[]; facilities: Facility[]; events: Event[]; notices: Notice[]; upiId: string };
export type Taken = Slot & { state: "Held" | "Booked"; title: string };
export type Mine = Slot & Pick<Booking, "id" | "state" | "paid">;
export type Complex = {
  towers: Tower[]; people: Person[]; facilities: Facility[]; bookings: Booking[]; events: Event[]; notices: Notice[]; providers: Provider[];
  share: { staff: string; guest: string; at: string } | null;
};
export type Role = "management" | "resident" | "family" | "security";

export const towerName = (t: Tower) => `${t.kind} ${t.code}`;
/** Floor by floor from the ground: A-101, A-102 and so on. */
export const flatsIn = (t: Tower) => Array.from({ length: t.floors * t.perFloor }, (_, i) => `${t.code}-${Math.floor(i / t.perFloor) + 1}${String((i % t.perFloor) + 1).padStart(2, "0")}`);
export const allFlats = (towers: Tower[]) => towers.flatMap(flatsIn);
export const ownerOf = (c: Complex, flat: string) => c.people.find((p) => p.flat === flat && p.role === "Owner" && p.state === "Approved");

export type FlatState = "Approved" | "Waiting" | "Empty";
export function flatState(c: Complex, flat: string): FlatState {
  const people = c.people.filter((p) => p.flat === flat);
  return people.some((p) => p.state === "Approved") ? "Approved" : people.length ? "Waiting" : "Empty";
}
export const countFlats = (c: Complex, flats: string[], state: FlatState) => flats.filter((f) => flatState(c, f) === state).length;

export const slotText = ([from, to]: [string, string]) => `${formatTime(from)} to ${formatTime(to)}`;
export const same = (a: Slot, b: Slot) => a.facility === b.facility && a.day === b.day && a.slot === b.slot;
/** A slot can't be booked or cancelled once it has started. */
export const started = (facility: Facility, s: Slot, now = new Date()) => `${s.day} ${facility.slots[s.slot]?.[0] ?? ""}` <= `${todayInIndia(now)} ${timeInIndia(now)}`;
export const takenIn = (bookings: Booking[]): Taken[] => bookings.flatMap(({ facility, day, slot, state, title }) => (state === "Refused" ? [] : [{ facility, day, slot, state, title }]));

export function slotState(facility: Facility, taken: Taken[], s: Slot, now = new Date()): "Free" | "Held" | "Booked" | "Over" {
  return taken.find((t) => same(t, s))?.state ?? (started(facility, s, now) ? "Over" : "Free");
}

/** Adds a booking, or returns null when the slot is no longer free. A paid one waits for management. */
export function addBooking(c: Complex, booking: Omit<Booking, "state" | "paid" | "online">, now = new Date()): Complex | null {
  const facility = c.facilities.find((f) => f.id === booking.facility);
  if (!facility?.slots[booking.slot] || slotState(facility, takenIn(c.bookings), booking, now) !== "Free") return null;
  return { ...c, bookings: [...c.bookings, { ...booking, state: booking.title || facility.price === 0 ? "Booked" : "Held", paid: false, online: false }] };
}

export const setBooking = (c: Complex, id: string, change: Partial<Booking> | null): Complex => ({ ...c, bookings: change ? c.bookings.map((b) => (b.id === id ? { ...b, ...change } : b)) : c.bookings.filter((b) => b.id !== id) });

/** Why this person can't be approved, or "" when they can. */
export function approvalProblem(c: Complex, person: Person): string {
  if (!allFlats(c.towers).includes(person.flat)) return `There is no flat ${person.flat}.`;
  const owner = ownerOf(c, person.flat);
  if (person.role === "Owner" && owner) return `${person.flat} already has an owner, ${owner.name}.`;
  if (person.role === "Family" && !owner) return `${person.flat} has no approved owner yet.`;
  return "";
}
export const answerPerson = (c: Complex, id: string, approve: boolean): Complex => ({ ...c, people: approve ? c.people.map((p) => (p.id === id ? { ...p, state: "Approved" } : p)) : c.people.filter((p) => p.id !== id) });

export const waiting = (c: Complex) => ({ payments: c.bookings.filter((b) => b.state === "Held"), people: c.people.filter((p) => p.state === "Waiting") });

/** Takes in what came from residents' phones. */
export const receive = (c: Complex, people: Person[], bookings: Booking[]): Complex => ({ ...c, people: [...c.people.filter((p) => !p.online), ...people], bookings: [...c.bookings.filter((b) => !b.online), ...bookings] });
/** After the link closes, approved people and their bookings stay here. */
export const unshare = (c: Complex): Complex => ({
  ...c, share: null,
  people: c.people.filter((p) => !p.online || p.state === "Approved").map((p) => ({ ...p, online: false })),
  bookings: c.bookings.filter((b) => !b.online || b.state === "Booked").map((b) => ({ ...b, online: false })),
});
export const shareOpen = (c: Complex, now = Date.now()) => c.share !== null && now - Date.parse(c.share.at) < LINK_HOURS * 3600_000;
export const boardOf = (c: Complex, upiId: string): Board => ({ towers: c.towers, facilities: c.facilities, events: c.events, notices: c.notices, upiId });

export type Entry = { day: string; time: string; title: string; detail: string; event: boolean; held: boolean };
/** Bookings and events in order. A booking never says whose it is. */
export function calendar(board: Board, taken: Taken[]): Entry[] {
  const booked = taken.flatMap((t): Entry[] => {
    const facility = board.facilities.find((f) => f.id === t.facility);
    const slot = facility?.slots[t.slot];
    if (!slot) return [];
    return [{ day: t.day, time: slot[0], title: t.title || `${facility.name} ${t.state === "Held" ? "held" : "booked"}`, detail: t.title ? `${facility.name}, ${slotText(slot)}` : slotText(slot), event: t.title !== "", held: t.state === "Held" }];
  });
  const events = board.events.map((e): Entry => ({ day: e.day, time: e.time, title: e.title, detail: formatTime(e.time), event: true, held: false }));
  return [...booked, ...events].toSorted((a, b) => `${a.day} ${a.time}`.localeCompare(`${b.day} ${b.time}`));
}
/** Six weeks or fewer, Monday first. Days of other months are null. */
export function monthGrid(month: string): (string | null)[] {
  const first = `${month}-01`;
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days = Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter((d) => d.startsWith(month));
  return [...Array<null>(lead).fill(null), ...days];
}

/** What the guard types can be a flat number, with or without the dash, or a name. */
export function findFlats(c: Complex, typed: string): string[] {
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const key = plain(typed);
  if (!key) return [];
  return allFlats(c.towers).filter((flat) => plain(flat).startsWith(key) || (key.length > 1 && c.people.some((p) => p.flat === flat && p.state === "Approved" && plain(p.name).startsWith(key)))).slice(0, 8);
}

export function sampleComplex(today = todayInIndia()): Complex {
  const towers: Tower[] = [{ kind: "Tower", code: "A", floors: 4, perFloor: 4 }, { kind: "Tower", code: "B", floors: 4, perFloor: 4 }];
  const empty = ["A-101", "A-303", "B-104", "B-202", "B-403", "B-201"];
  const names = ["Kabir", "Meera", "Imran", "Asha", "Vikram", "Farah", "Rohan", "Leela", "Joseph", "Kavita", "Sameer", "Anita", "Dev", "Tara", "Nikhil", "Ritu", "Salma", "Gopal", "Maya", "Harish", "Ira", "Manoj", "Sunita", "Yusuf", "Pooja"];
  const person = (id: string, name: string, flat: string, role: Person["role"], state: Person["state"] = "Approved", listed = false): Person => ({ id, name, flat, role, state, listed, online: false });
  const owners = allFlats(towers).filter((f) => !empty.includes(f) && f !== "B-304").map((flat, i) => person(`here-o${i}`, names[i], flat, "Owner", "Approved", i % 7 === 1));
  const booking = (n: number, facility: number, ahead: number, slot: number, who: string, state: Booking["state"], title = ""): Booking => ({ id: `here-b${n}`, facility, day: addDays(today, ahead), slot, person: who, title, state, paid: state === "Held", online: false });
  const hourly = PATTERNS["Every hour, morning and evening"];
  return {
    towers,
    people: [person("here-1", "Priya", "B-304", "Owner"), person("here-2", "Arjun", "B-304", "Family"), person("here-3", "Nisha", "B-304", "Family", "Waiting"), person("here-4", "Rahul", "B-201", "Owner", "Waiting"), ...owners],
    facilities: [
      { id: 1, name: "Community hall", price: 2000, slots: PATTERNS["Three parts of the day"] },
      { id: 2, name: "Badminton court", price: 100, slots: hourly },
      { id: 3, name: "Table tennis board", price: 0, slots: hourly },
      { id: 4, name: "Terrace", price: 1000, slots: PATTERNS["Evening only"] },
      { id: 5, name: "Lounge", price: 300, slots: PATTERNS["Three parts of the day"] },
    ],
    bookings: [
      booking(1, 1, 1, 0, "here-o4", "Booked"), booking(2, 1, 1, 1, "here-o0", "Held"), booking(3, 2, 2, 1, "here-o6", "Booked"),
      booking(4, 4, 5, 0, "here-o9", "Booked"), booking(5, 1, 9, 0, "", "Booked", "Annual general meeting"), booking(6, 2, 3, 4, "here-1", "Booked"),
    ],
    events: [{ id: 1, title: "Morning yoga in the garden", day: addDays(today, 2), time: "06:30" }],
    notices: [{ id: 1, title: "Water tank cleaning", text: "No water from 10 AM to 1 PM on Tuesday. Please store some." }],
    providers: [
      { id: 1, name: "Sample Electricals", job: "Electrician", hours: "9 AM to 8 PM" }, { id: 2, name: "Sample Plumbing", job: "Plumber", hours: "8 AM to 7 PM" },
      { id: 3, name: "Sample Clinic", job: "Doctor", hours: "10 AM to 1 PM" }, { id: 4, name: "Sample Lift Care", job: "Lift repair", hours: "Any time" },
    ],
    share: null,
  };
}
