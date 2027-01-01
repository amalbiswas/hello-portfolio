import { todayInIndia } from "../../shared/format.ts";
import { GST, LINK_HOURS, SERVICE } from "./config.ts";

export type Item = { id: number; name: string; price: number; group: string; soldOut: boolean };
/** The name and price stay as they were when the order was sent. */
export type Line = { id: number; name: string; price: number; qty: number };
export type Ticket = { id: string; table: number; at: string; lines: Line[]; note: string; state: "New" | "Cooking" | "Ready"; /** Sent from a customer's own phone. */ online: boolean };
export type Bill = { no: number; table: number; at: string; lines: Line[]; gst: boolean; service: boolean; paid: "Cash" | "UPI" };
export type Cafe = {
  menu: Item[];
  tables: number;
  gst: boolean;
  tickets: Ticket[];
  /** Tables that asked for the bill. */
  asks: { table: number; online: boolean }[];
  /** Tables that agreed to a service charge. */
  service: number[];
  bills: Bill[];
  share: { staff: string; seats: string[]; at: string } | null;
};
export type TableState = "Free" | "New order" | "Cooking" | "Eating" | "Wants the bill";
/** What a customer's phone may know about its own table. */
export type View = { tickets: Pick<Ticket, "id" | "lines" | "note" | "state">[]; gst: boolean; service: boolean; paid: Pick<Bill, "no" | "at" | "paid"> | null };

export const count = (lines: Line[]) => lines.reduce((sum, l) => sum + l.qty, 0);
export const sum = (lines: Line[]) => lines.reduce((total, l) => total + l.price * l.qty, 0);
export const billNo = (no: number) => `BB-${String(no).padStart(4, "0")}`;
export const nextBill = (cafe: Cafe) => Math.max(0, ...cafe.bills.map((b) => b.no)) + 1;
export const ticketsAt = (cafe: Cafe, table: number) => cafe.tickets.filter((t) => t.table === table).toSorted((a, b) => a.at.localeCompare(b.at));
export const toCook = (cafe: Cafe) => cafe.tickets.filter((t) => t.state === "Cooking").toSorted((a, b) => a.at.localeCompare(b.at));
export const minutesSince = (at: string, now: number) => Math.max(0, Math.floor((now - Date.parse(at)) / 60000));
export const shareOpen = (cafe: Cafe, now = Date.now()) => cafe.share !== null && now - Date.parse(cafe.share.at) < LINK_HOURS * 3600_000;

export function stateOf(cafe: Cafe, table: number): TableState {
  const tickets = ticketsAt(cafe, table);
  if (!tickets.length) return "Free";
  if (tickets.some((t) => t.state === "New")) return "New order";
  if (cafe.asks.some((a) => a.table === table)) return "Wants the bill";
  return tickets.some((t) => t.state === "Cooking") ? "Cooking" : "Eating";
}

/** Same item at the same price becomes one line of the bill. */
export function merge(lines: Line[]): Line[] {
  const merged: Line[] = [];
  for (const line of lines) {
    const same = merged.find((l) => l.id === line.id && l.price === line.price && l.name === line.name);
    if (same) same.qty += line.qty;
    else merged.push({ ...line });
  }
  return merged;
}

/** GST is counted on the items and on any service charge. Each half is rounded to a paisa, and the total to a rupee. */
export function totals(lines: Line[], gst: boolean, service: boolean) {
  const paise = Math.round(sum(lines) * 100);
  const charge = service ? Math.round((paise * SERVICE) / 100) : 0;
  const half = gst ? Math.round(((paise + charge) * GST) / 200) : 0;
  const exact = paise + charge + half * 2;
  const total = Math.round(exact / 100);
  return { items: paise / 100, service: charge / 100, half: half / 100, round: (total * 100 - exact) / 100, total };
}

/** Lines for what was picked, at today's price. Sold-out items are left out. */
export const pick = (menu: Item[], basket: Record<number, number>): Line[] =>
  menu.filter((i) => !i.soldOut && basket[i.id] > 0).map(({ id, name, price }) => ({ id, name, price, qty: basket[id] }));

export function addTicket(cafe: Cafe, table: number, lines: Line[], note: string, state: Ticket["state"], at = new Date().toISOString()): Cafe {
  const id = `here-${Math.max(0, ...cafe.tickets.map((t) => Number(t.id.replace("here-", "")) || 0)) + 1}`;
  return { ...cafe, tickets: [...cafe.tickets, { id, table, at, lines, note, state, online: false }] };
}

/** Saves a ticket in its new form, and drops it once nothing is left on it. */
export function putTicket(cafe: Cafe, ticket: Ticket): Cafe {
  const others = cafe.tickets.filter((t) => t.id !== ticket.id);
  return { ...cafe, tickets: ticket.lines.length ? [...others, ticket] : others };
}

/** Staff can change an item until the kitchen marks it ready. */
export function setQty(ticket: Ticket, line: Line, qty: number): Ticket {
  if (ticket.state === "Ready") return ticket;
  return { ...ticket, lines: ticket.lines.map((l) => (l === line ? { ...l, qty } : l)).filter((l) => l.qty > 0) };
}

/** Takes in the waiting orders from customers' phones. An order already accepted here stays accepted. */
export function receive(cafe: Cafe, orders: Ticket[], asked: number[]): Cafe {
  const kept = cafe.tickets.filter((t) => !t.online || t.state !== "New");
  const arrived = orders.filter((o) => !kept.some((t) => t.id === o.id));
  return { ...cafe, tickets: [...kept, ...arrived], asks: [...cafe.asks.filter((a) => !a.online), ...asked.map((table) => ({ table, online: true }))] };
}

/** The bill waits until the kitchen has nothing left for the table. */
export const canPay = (cafe: Cafe, table: number) => {
  const tickets = ticketsAt(cafe, table);
  return tickets.length > 0 && tickets.every((t) => t.state === "Ready");
};

export const billFor = (cafe: Cafe, table: number, paid: Bill["paid"], at = new Date().toISOString()): Bill => ({
  no: nextBill(cafe), table, at, lines: merge(ticketsAt(cafe, table).flatMap((t) => t.lines)), gst: cafe.gst, service: cafe.service.includes(table), paid,
});

/** Files the bill and frees the table. */
export const clearTable = (cafe: Cafe, bill: Bill): Cafe => ({
  ...cafe,
  bills: [...cafe.bills, bill],
  tickets: cafe.tickets.filter((t) => t.table !== bill.table),
  asks: cafe.asks.filter((a) => a.table !== bill.table),
  service: cafe.service.filter((t) => t !== bill.table),
});

/** An order still waiting is left out: the customer's phone already knows about it. */
export const viewOf = (cafe: Cafe, table: number, bill?: Bill): View => ({
  tickets: ticketsAt(cafe, table).filter((t) => t.state !== "New").map(({ id, lines, note, state }) => ({ id, lines, note, state })),
  gst: cafe.gst,
  service: cafe.service.includes(table),
  paid: bill ? { no: bill.no, at: bill.at, paid: bill.paid } : null,
});

export const billsToday = (cafe: Cafe, today = todayInIndia()) => cafe.bills.filter((b) => todayInIndia(new Date(b.at)) === today).toSorted((a, b) => b.no - a.no);
export const totalOf = (bill: Bill) => totals(bill.lines, bill.gst, bill.service).total;

export function sampleCafe(now = Date.now()): Cafe {
  const menu: Item[] = ([
    ["Veg cutlet", 90, "Snacks"], ["Paneer sandwich", 120, "Snacks"], ["Egg roll", 100, "Snacks"], ["Samosa plate", 40, "Snacks"],
    ["Veg noodles", 140, "Meals"], ["Egg fried rice", 150, "Meals"], ["Veg thali", 180, "Meals"],
    ["Masala chai", 30, "Drinks"], ["Cold coffee", 80, "Drinks"], ["Lemon soda", 50, "Drinks"],
  ] as const).map(([name, price, group], i) => ({ id: i + 1, name, price, group, soldOut: name === "Veg thali" }));
  const lines = (basket: Record<number, number>) => pick(menu, basket);
  const ago = (minutes: number) => new Date(now - minutes * 60000).toISOString();
  const ticket = (n: number, table: number, minutes: number, basket: Record<number, number>, state: Ticket["state"], note = ""): Ticket => ({ id: `here-${n}`, table, at: ago(minutes), lines: lines(basket), note, state, online: false });
  return {
    menu, tables: 8, gst: true,
    tickets: [
      ticket(1, 2, 34, { 5: 2, 9: 1, 10: 1 }, "Ready"),
      ticket(2, 6, 48, { 6: 1, 3: 1, 8: 2 }, "Ready"),
      ticket(3, 3, 9, { 5: 1, 10: 1 }, "Cooking"),
      ticket(4, 8, 3, { 3: 2 }, "Cooking"),
      ticket(5, 4, 1, { 8: 2, 1: 1, 2: 1 }, "New", "Less spicy, please"),
    ],
    asks: [{ table: 6, online: false }],
    service: [],
    bills: [
      { no: 39, table: 5, at: ago(95), lines: lines({ 4: 2, 8: 2 }), gst: true, service: false, paid: "Cash" },
      { no: 40, table: 1, at: ago(80), lines: lines({ 2: 2, 9: 2 }), gst: true, service: false, paid: "UPI" },
      { no: 41, table: 7, at: ago(55), lines: lines({ 5: 1, 6: 2, 10: 3 }), gst: true, service: false, paid: "UPI" },
    ],
    share: null,
  };
}
