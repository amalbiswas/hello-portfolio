import { createLocalStore, matches, parseAs } from "@/shared/localStore";
import { addBooking, answerPerson, sampleComplex, setBooking, shareOpen, type Booking, type Complex, type Person } from "./logic";
import { admitOnline, BOARD, oneOf, placeOnline, settleOnline, SLOT } from "./shared";

export type Toast = (text: string, undo?: () => void) => void;

const isDate = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));

export const store = createLocalStore<Complex>(
  "lobby-hello-demo",
  parseAs<Complex>({
    ...BOARD,
    people: [{ id: "string", name: "string", flat: "string", role: oneOf("Owner", "Family"), state: oneOf("Waiting", "Approved"), listed: "boolean", online: "boolean" }],
    bookings: [{ ...SLOT, id: "string", person: "string", title: "string", state: oneOf("Held", "Booked", "Refused"), paid: "boolean", online: "boolean" }],
    providers: [{ id: "number", name: "string", job: "string", hours: "string" }],
    share: (v) => v === null || matches(v, { staff: "string", guest: "string", at: isDate }),
  }),
  sampleComplex,
);

const staffOf = (c: Complex) => (shareOpen(c) ? c.share!.staff : null);
/** Counts the answers given here, so that a list fetched before one can't undo it on screen. */
export const answers = { given: 0 };
const NO_SIGNAL = "No signal, so nothing was changed. Please try again.";

/** Books on this device. While phones can book too, the database decides who gets the slot. Returns the problem, or "". */
export async function place(booking: Omit<Booking, "id" | "state" | "paid" | "online">): Promise<string> {
  const c = store.now();
  const staff = staffOf(c);
  const made = { ...booking, id: `here-${Date.now()}` };
  const after = addBooking(c, made);
  if (!after) return "That slot has just been taken. Please pick another.";
  if (staff) {
    try {
      const result = await placeOnline(staff, made);
      if (result !== "ok") return result === "closed" ? "The residents' link has closed. Please try again." : "That slot has just been taken. Please pick another.";
    } catch { return NO_SIGNAL; }
  }
  store.update((now) => addBooking(now, made) ?? now);
  return "";
}

/** Answers or takes away a booking. Returns the problem, or "". */
export async function settle(booking: Booking, state: "Booked" | "Refused" | "Free"): Promise<string> {
  const staff = staffOf(store.now());
  // A refused booking holds no slot, so clearing it concerns this device only.
  if (staff && booking.state !== "Refused") {
    try { if (!(await settleOnline(staff, booking.id, state))) return "The resident has just cancelled this."; } catch { return NO_SIGNAL; }
  }
  answers.given++;
  store.update((now) => setBooking(now, booking.id, state === "Free" ? null : { state }));
  return "";
}

export async function admit(person: Person, approve: boolean): Promise<string> {
  const staff = staffOf(store.now());
  if (staff && person.online) {
    try { if (!(await admitOnline(staff, person.id, approve))) return "This was already answered."; } catch { return NO_SIGNAL; }
  }
  answers.given++;
  store.update((now) => answerPerson(now, person.id, approve));
  return "";
}
