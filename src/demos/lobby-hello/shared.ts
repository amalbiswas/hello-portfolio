import { matches, type Shape } from "@/shared/localStore";
import { callDatabase } from "@/shared/supabase";
import { boardOf, type Board, type Booking, type Complex, type Mine, type Person, type Slot, type Taken } from "./logic";

export const oneOf = (...names: string[]) => (v: unknown) => names.includes(v as string);
export const isDay = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = (v: unknown) => typeof v === "string" && /^\d{2}:\d{2}$/.test(v);
const isSlots = (v: unknown) => matches(v, [(s) => Array.isArray(s) && s.length === 2 && s.every(isTime)]);
export const SLOT = { facility: "number", day: isDay, slot: "number" } as const;
export const BOARD: Record<string, Shape> = {
  towers: [{ kind: oneOf("Tower", "Block"), code: "string", floors: "number", perFloor: "number" }],
  facilities: [{ id: "number", name: "string", price: "number", slots: isSlots }],
  events: [{ id: "number", title: "string", day: isDay, time: isTime }],
  notices: [{ id: "number", title: "string", text: "string" }],
};
const PERSON = { name: "string", flat: "string", role: oneOf("Owner", "Family") } as const;
export const isToken = (v: string) => /^[0-9a-f-]{36}$/.test(v);

/** What one phone sees. `me` is null until its owner asks to join. */
export type Visit = { name: string; board: Board; taken: Taken[]; me: (Pick<Person, "name" | "flat" | "role"> & { state: Person["state"] | "Declined" }) | null; mine: Mine[] };

// For management -----------------------------------------------------------

export async function openLink(name: string, c: Complex, upiId: string, today: string): Promise<{ staff: string; guest: string }> {
  const bookings = c.bookings.filter((b) => b.state !== "Refused" && b.day >= today).map(({ id, facility, day, slot, title, state }) => ({ id, facility, day, slot, title, state }));
  const made = await callDatabase("lobby_open", { p_name: name, p_board: boardOf(c, upiId), p_bookings: bookings });
  if (!matches(made, { staff: "string", guest: "string" })) throw new Error("The database sent no link");
  return made as { staff: string; guest: string };
}
export const closeLink = (staff: string) => callDatabase("lobby_close", { p_staff: staff });

/** Null when the link's day is over. */
export async function sync(staff: string, changed: Board | null): Promise<{ people: Person[]; bookings: Booking[] } | null> {
  const got = await callDatabase("lobby_sync", { p_staff: staff, p_board: changed });
  if (got === null) return null;
  const fits = matches(got, { people: [{ ...PERSON, id: "string", state: oneOf("Waiting", "Approved") }], bookings: [{ ...SLOT, id: "string", person: "string", state: oneOf("Held", "Booked", "Refused"), paid: "boolean" }] });
  if (!fits) throw new Error("The database sent requests this page can't read");
  const { people, bookings } = got as { people: Omit<Person, "listed" | "online">[]; bookings: Omit<Booking, "title" | "online">[] };
  return { people: people.map((p) => ({ ...p, listed: false, online: true })), bookings: bookings.map((b) => ({ ...b, title: "", online: true })) };
}
export const placeOnline = (staff: string, b: Slot & { id: string; title: string }) => callDatabase("lobby_place", { p_staff: staff, p_id: b.id, p_facility: b.facility, p_day: b.day, p_slot: b.slot, p_title: b.title });
export const settleOnline = async (staff: string, id: string, state: "Booked" | "Refused" | "Free") => (await callDatabase("lobby_settle", { p_staff: staff, p_id: id, p_state: state })) === true;
export const admitOnline = async (staff: string, id: string, approve: boolean) => (await callDatabase("lobby_admit", { p_staff: staff, p_person: id, p_approve: approve })) === true;

// For a resident's phone ------------------------------------------------------

/** Null when the link has closed. */
export async function readLink(guest: string, me: string | null): Promise<Visit | null> {
  const got = await callDatabase("lobby_view", { p_guest: guest, p_me: me });
  if (got === null) return null;
  const fits = matches(got, {
    name: "string", board: { ...BOARD, upiId: "string" }, taken: [{ ...SLOT, state: oneOf("Held", "Booked"), title: "string" }],
    me: (v) => v === null || matches(v, { ...PERSON, state: oneOf("Waiting", "Approved", "Declined") }),
    mine: [{ ...SLOT, id: "string", state: oneOf("Held", "Booked", "Refused"), paid: "boolean" }],
  });
  if (!fits) throw new Error("The database sent a page this phone can't read");
  return got as Visit;
}
export async function join(guest: string, name: string, flat: string, role: Person["role"]): Promise<string | null> {
  const token = await callDatabase("lobby_join", { p_guest: guest, p_name: name, p_flat: flat, p_role: role });
  return typeof token === "string" ? token : null;
}
export const request = (me: string, s: Slot) => callDatabase("lobby_request", { p_me: me, p_facility: s.facility, p_day: s.day, p_slot: s.slot });
export const sayPaid = async (me: string, id: string) => (await callDatabase("lobby_paid", { p_me: me, p_id: id })) === true;
export const cancelOnline = async (me: string, id: string) => (await callDatabase("lobby_cancel", { p_me: me, p_id: id })) === true;
