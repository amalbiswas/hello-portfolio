import { addDays, addMonths, formatDate } from "../../shared/format.ts";
import { BANK_RATES, RULES, type LANGUAGES } from "./config.ts";

export type Language = (typeof LANGUAGES)[number];
export const ENTRY_KINDS = ["sent", "promise", "paid", "problem", "time", "note", "payment"] as const;
/**
 * One line of a bill's history. "paid" is what the buyer says, "payment" is money the owner has seen.
 * `by` is the promised date. `amount` is 0 when the buyer didn't name one. `closed` is the day a problem or a "paid" was settled.
 */
export type Entry = { id: number; on: string; kind: (typeof ENTRY_KINDS)[number]; text: string; by: string; amount: number; closed: string };
export type Buyer = { id: number; name: string; contact: string; phone: string; language: Language };
export type Bill = { id: number; buyerId: number; no: string; amount: number; delivered: string; days: number; written: boolean; proof: string; log: Entry[] };
export type Firm = { small: boolean; trader: boolean; udyamOn: string };
export type Desk = { firm: Firm; buyers: Buyer[]; bills: Bill[] };

export const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((item) => item.id)) + 1;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** The next entry for a bill, with the fields it doesn't need left empty. */
export const entry = (bill: Pick<Bill, "log">, on: string, kind: Entry["kind"], rest: Partial<Entry> = {}): Entry => ({ id: nextId(bill.log), on, kind, text: "", by: "", amount: 0, closed: "", ...rest });

const inPaise = (rupees: number) => Math.round(rupees * 100) / 100;
export const received = (bill: Bill, upto = "9999-12-31") => inPaise(bill.log.reduce((sum, e) => sum + (e.kind === "payment" && e.on <= upto ? e.amount : 0), 0));
export const balance = (bill: Bill) => inPaise(Math.max(0, bill.amount - received(bill)));

/** Why the 45-day law doesn't cover this bill, or "" when it does. */
export function notCovered(firm: Firm, bill: Pick<Bill, "delivered">): string {
  if (!firm.small) return "The law covers micro and small firms only.";
  if (firm.trader) return "Firms that only buy and resell goods are generally not covered.";
  if (!firm.udyamOn) return "The firm needs a Udyam registration.";
  if (firm.udyamOn > bill.delivered) return "The Udyam registration came after this delivery.";
  return "";
}

export type Due = { on: string; accepted: string; why: string };

/** The last day to pay. `on` is "" while an early written objection is still open, because the legal clock hasn't started. */
export function dueOf(bill: Bill, firm: Firm): Due {
  const agreed = count(bill.days, "day");
  if (notCovered(firm, bill)) return { on: addDays(bill.delivered, bill.days), accepted: bill.delivered, why: `${agreed} from delivery, as agreed.` };
  // Section 2(b): an objection in writing within 15 days moves acceptance to the day it is settled. A message counts as writing here, which never overstates the claim.
  const objections = bill.log.filter((e) => e.kind === "problem" && e.on >= bill.delivered && daysBetween(bill.delivered, e.on) <= RULES.unwritten);
  if (objections.some((e) => !e.closed)) return { on: "", accepted: "", why: "The buyer objected within 15 days of delivery. The days are counted from when that is settled." };
  const accepted = objections.reduce((last, e) => (e.closed > last ? e.closed : last), bill.delivered);
  const from = accepted === bill.delivered ? "from delivery" : "from the day the problem was settled";
  if (!bill.written) return { on: addDays(accepted, RULES.unwritten), accepted, why: `15 days ${from}, because no terms were agreed in writing.` };
  if (bill.days > RULES.longest) return { on: addDays(accepted, RULES.longest), accepted, why: `45 days ${from}. ${agreed} were agreed, but the law allows no more than 45.` };
  return { on: addDays(accepted, bill.days), accepted, why: `${agreed} ${from}, as agreed in writing.` };
}

const bankRate = (day: string) => BANK_RATES.findLast(([from]) => from <= day)?.[1] ?? BANK_RATES[0][1];
/** Legal interest in percent a year. */
export const legalRate = (day: string) => 3 * bankRate(day);

/**
 * Section 16 interest: compound, with monthly rests, from the day after the due date up to and including `upto`.
 * Part payments come off the bill first and nothing is added once it is paid, so the estimate stays on the low side.
 */
export function interest(bill: Bill, firm: Firm, upto: string): number {
  const due = dueOf(bill, firm).on;
  if (notCovered(firm, bill) || !due) return 0;
  const start = addDays(due, 1);
  let added = 0;
  for (let month = 0, from = start; from <= upto; month++) {
    const next = addMonths(start, month + 1);
    const days = daysBetween(from, next);
    let running = 0;
    for (let day = from; day < next && day <= upto; day = addDays(day, 1)) {
      const owed = bill.amount - received(bill, addDays(day, -1));
      if (owed <= 0) return Math.round(added + running);
      running += ((owed + added) * legalRate(day)) / 1200 / days;
    }
    added += running;
    from = next;
  }
  return Math.round(added);
}

export type Outcome = "kept" | "broken" | "waiting" | "changed";
/** What became of a promise. One that was replaced before its date is "changed", not broken. */
export function outcome(bill: Bill, promise: Entry, today: string): Outcome {
  const wanted = Math.min(promise.amount || Infinity, inPaise(bill.amount - bill.log.reduce((sum, e) => sum + (e.kind === "payment" && e.on < promise.on ? e.amount : 0), 0)));
  const got = bill.log.reduce((sum, e) => sum + (e.kind === "payment" && e.on >= promise.on && e.on <= promise.by ? e.amount : 0), 0);
  if (inPaise(got) >= wanted) return "kept";
  if (bill.log.some((e) => e.kind === "promise" && e.id > promise.id && e.on <= promise.by)) return "changed";
  return today > promise.by ? "broken" : "waiting";
}

export type State = {
  kind: "settled" | "problem" | "check" | "promised" | "broken" | "asked" | "late" | "soon" | "early";
  reason: string;
  /** Days past the due date. Negative before it, 0 while the clock hasn't started. */
  late: number;
  owed: number;
  due: Due;
  /** The promise that is waiting or broken. */
  promise?: Entry;
  /** A message went out in the last few days and the buyer hasn't answered yet. */
  resting: boolean;
  /** The last thing the buyer did was ask for more time. */
  asked: boolean;
};

export function stateOf(bill: Bill, firm: Firm, today: string): State {
  const due = dueOf(bill, firm);
  const owed = balance(bill);
  const late = due.on ? daysBetween(due.on, today) : 0;
  const said = bill.log.filter((e) => e.kind !== "payment");
  const last = said.at(-1);
  const resting = last?.kind === "sent" && daysBetween(last.on, today) < RULES.rest;
  const asked = last?.kind === "time";
  const base = { late, owed, due, resting, asked };
  if (owed === 0) return { ...base, kind: "settled", reason: "Paid in full" };
  const problem = said.findLast((e) => e.kind === "problem" && !e.closed);
  if (problem) return { ...base, kind: "problem", reason: `Problem to settle: ${problem.text || "no details noted"}` };
  if (said.some((e) => e.kind === "paid" && !e.closed)) return { ...base, kind: "check", reason: "The buyer says it is paid. Check your bank." };
  const promise = said.findLast((e) => e.kind === "promise");
  const kept = promise && outcome(bill, promise, today);
  if (promise && kept === "waiting") return { ...base, promise, kind: "promised", reason: `Promised by ${formatDate(promise.by)}` };
  if (promise && kept === "broken") return { ...base, promise, kind: "broken", reason: `Promised by ${formatDate(promise.by)}, not received` };
  if (late > 0 && asked) return { ...base, kind: "asked", reason: `Asked for more time, gave no date. ${count(late, "day")} late` };
  if (late > 0) return { ...base, kind: "late", reason: `${count(late, "day")} late` };
  return { ...base, kind: late >= -RULES.soon ? "soon" : "early", reason: late === 0 ? "Due today" : `Due on ${formatDate(due.on)}` };
}

export type Row = { bill: Bill; state: State };
export const rowsOf = (desk: Desk, today: string): Row[] => desk.bills.map((bill) => ({ bill, state: stateOf(bill, desk.firm, today) }));

/** What is late, split by how long it has been late. */
export function ageing(rows: Row[]) {
  const late = rows.filter(({ state }) => state.late > 0 && state.owed > 0);
  const sum = (from: number, to: number) => inPaise(late.reduce((total, { state }) => total + (state.late >= from && state.late <= to ? state.owed : 0), 0));
  return { total: sum(1, Infinity), split: [["Over 30 days", sum(31, Infinity)], ["16 to 30 days", sum(16, 30)], ["Up to 15 days", sum(1, 15)]] as const };
}

/** `act` needs the owner today: broken promises first, then the most days late, then the largest amount. `wait` is with the buyer. */
export function todayList(desk: Desk, today: string): { act: Row[]; wait: Row[] } {
  const rows = rowsOf(desk, today).filter(({ state }) => state.kind !== "settled" && state.kind !== "early");
  // Something only the owner can settle stays on the list, even just after a message.
  const waits = ({ state }: Row) => state.kind === "promised" || (state.resting && state.kind !== "problem" && state.kind !== "check");
  const order = (a: Row, b: Row) => Number(b.state.kind === "broken") - Number(a.state.kind === "broken") || b.state.late - a.state.late || b.state.owed - a.state.owed || a.bill.id - b.bill.id;
  return { act: rows.filter((r) => !waits(r)).toSorted(order), wait: rows.filter(waits).toSorted(order) };
}

/** Firm wording is only offered once gentler ways have failed. */
export const firmAllowed = (state: State) => state.kind === "broken" || state.late >= RULES.firm;

/** How a buyer has behaved over all bills. `usual` is the average delay on bills paid in full, or null when there are none. */
export function habits(desk: Desk, buyerId: number, today: string) {
  const bills = desk.bills.filter((b) => b.buyerId === buyerId);
  const outcomes = bills.flatMap((b) => b.log.filter((e) => e.kind === "promise").map((p) => outcome(b, p, today)));
  const delays = bills.filter((b) => balance(b) === 0).map((b) => {
    const last = b.log.reduce((day, e) => (e.kind === "payment" && e.on > day ? e.on : day), "");
    return Math.max(0, daysBetween(dueOf(b, desk.firm).on || last, last));
  });
  return {
    kept: outcomes.filter((o) => o === "kept").length,
    broken: outcomes.filter((o) => o === "broken").length,
    usual: delays.length ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length) : null,
  };
}

/** Made-up bills, dated so that every kind of follow-up is on the list today. */
export function sampleDesk(today: string): Desk {
  const day = (n: number) => addDays(today, n);
  const log = (...list: [number, Entry["kind"], Partial<Entry>?][]): Entry[] => list.map(([n, kind, rest], i) => ({ id: i + 1, on: day(n), kind, text: "", by: "", amount: 0, closed: "", ...rest }));
  return {
    firm: { small: true, trader: false, udyamOn: "2023-04-03" },
    buyers: [
      { id: 1, name: "Sample Pumps Ltd", contact: "Rohit", phone: "", language: "English" },
      { id: 2, name: "Sample Switchgear", contact: "Kavita", phone: "", language: "Hindi" },
      { id: 3, name: "Sample Auto Parts", contact: "Arif", phone: "", language: "English" },
      { id: 4, name: "Sample Tea Packers", contact: "Tapan", phone: "", language: "Bengali" },
      { id: 5, name: "Sample Furniture Works", contact: "Meena", phone: "", language: "Hindi" },
    ],
    bills: [
      { id: 1, buyerId: 1, no: "SE/1042", amount: 184000, delivered: day(-52), days: 30, written: true, proof: "Signed challan 118", log: log([-20, "sent", { text: "Gentle" }], [-12, "promise", { by: day(-3), text: "Will clear it by next week" }]) },
      { id: 2, buyerId: 3, no: "SE/1049", amount: 340000, delivered: day(-60), days: 90, written: true, proof: "Signed challan 121", log: log([-14, "sent", { text: "Clear" }], [-10, "payment", { amount: 100000 }]) },
      { id: 3, buyerId: 2, no: "SE/1051", amount: 92500, delivered: day(-27), days: 45, written: false, proof: "", log: log([-9, "sent", { text: "Gentle" }], [-5, "time", { text: "Our own payment is stuck" }]) },
      { id: 4, buyerId: 5, no: "SE/1058", amount: 128000, delivered: day(-24), days: 20, written: true, proof: "Signed challan 130", log: log([-12, "problem", { text: "2 brackets were short" }]) },
      { id: 5, buyerId: 3, no: "SE/1054", amount: 47200, delivered: day(-38), days: 30, written: true, proof: "Email from their store", log: log([-4, "sent", { text: "Gentle" }], [-1, "paid", { text: "Sent it by NEFT" }]) },
      { id: 6, buyerId: 4, no: "SE/1055", amount: 76000, delivered: day(-35), days: 30, written: true, proof: "Signed challan 126", log: log([-3, "sent", { text: "Gentle" }], [-2, "promise", { by: day(3), text: "Will pay after the weekend" }]) },
      { id: 7, buyerId: 4, no: "SE/1063", amount: 56000, delivered: day(-13), days: 15, written: true, proof: "Signed challan 137", log: [] },
      { id: 8, buyerId: 1, no: "SE/1066", amount: 215000, delivered: day(-6), days: 30, written: true, proof: "Signed challan 140", log: [] },
      { id: 9, buyerId: 1, no: "SE/0991", amount: 150000, delivered: day(-130), days: 30, written: true, proof: "Signed challan 88", log: log([-95, "promise", { by: day(-88) }], [-80, "payment", { amount: 150000 }]) },
      { id: 10, buyerId: 4, no: "SE/0987", amount: 64000, delivered: day(-110), days: 30, written: true, proof: "Signed challan 84", log: log([-78, "promise", { by: day(-74) }], [-75, "payment", { amount: 64000 }]) },
    ],
  };
}
