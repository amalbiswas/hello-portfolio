import { matches } from "@/shared/localStore";
import { callDatabase } from "@/shared/supabase";
import { viewOf, type Cafe, type Item, type Line, type Ticket, type View } from "./logic";

const isDate = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));
export const ITEM = { id: "number", name: "string", price: "number", group: "string", soldOut: "boolean" } as const;
export const LINE = { id: "number", name: "string", price: "number", qty: "number" } as const;
const state = (...names: string[]) => (v: unknown) => names.includes(v as string);
export const isToken = (v: string) => /^[0-9a-f-]{36}$/.test(v);

const isView = (v: unknown) => v === null || matches(v, {
  tickets: [{ id: "string", lines: [LINE], note: "string", state: state("Cooking", "Ready") }], gst: "boolean", service: "boolean",
  paid: (p) => p === null || matches(p, { no: "number", at: isDate, paid: state("Cash", "UPI") }),
});

export type Visit = {
  name: string; table: number; menu: Item[]; view: View | null; asked: boolean; open: boolean;
  /** Orders the cafe hasn't accepted. */
  orders: { id: string; lines: Line[]; note: string; state: "new" | "declined" }[];
};

const views = (cafe: Cafe) => Object.fromEntries(Array.from({ length: cafe.tables }, (_, i) => [i + 1, viewOf(cafe, i + 1)]));

export async function openCafe(name: string, cafe: Cafe): Promise<{ staff: string; seats: string[] }> {
  const made = await callDatabase("bistro_open", { p_name: name, p_menu: cafe.menu, p_tables: cafe.tables });
  if (!matches(made, { staff: "string", seats: ["string"] })) throw new Error("The database sent no table codes");
  return made as { staff: string; seats: string[] };
}

export const closeCafe = (staff: string) => callDatabase("bistro_close", { p_staff: staff });

/** What the customers' phones should show. It is sent only when it has changed. */
export const published = (cafe: Cafe) => JSON.stringify({ p_menu: cafe.menu, p_views: views(cafe) });

/** Null when the cafe's day is over. */
export async function sync(staff: string, changed: string | null): Promise<{ orders: Ticket[]; asked: number[] } | null> {
  const got = await callDatabase("bistro_sync", { p_staff: staff, ...(changed ? JSON.parse(changed) : { p_menu: null, p_views: null }) });
  if (got === null) return null;
  if (!matches(got, { orders: [{ id: "string", table: "number", at: isDate, lines: [LINE], note: "string" }], asked: ["number"] })) throw new Error("The database sent orders this page can't read");
  const { orders, asked } = got as { orders: Omit<Ticket, "state" | "online">[]; asked: number[] };
  return { orders: orders.map((o) => ({ ...o, state: "New", online: true })), asked };
}

/** False when the customer took the order back first. */
export const answer = async (staff: string, ticket: Ticket, accept: boolean, after: Cafe) =>
  (await callDatabase("bistro_answer", { p_staff: staff, p_order: ticket.id, p_accept: accept, p_view: viewOf(after, ticket.table) })) === true;

export const clearOnline = (staff: string, table: number, view: View) => callDatabase("bistro_clear", { p_staff: staff, p_table: table, p_view: view });

export async function sit(seat: string): Promise<string | null> {
  const token = await callDatabase("bistro_sit", { p_seat: seat });
  return typeof token === "string" ? token : null;
}

/** Null when the link has closed. */
export async function readVisit(token: string): Promise<Visit | null> {
  const got = await callDatabase("bistro_visit", { p_visit: token });
  if (got === null) return null;
  const fits = matches(got, { name: "string", table: "number", menu: [ITEM], view: isView, asked: "boolean", open: "boolean", orders: [{ id: "string", lines: [LINE], note: "string", state: state("new", "declined") }] });
  if (!fits) throw new Error("The database sent a table this page can't read");
  return got as Visit;
}

export const sendOrder = (token: string, basket: Record<number, number>, note: string) => callDatabase("bistro_order", { p_visit: token, p_items: basket, p_note: note });
export const cancelOrder = async (token: string, id: string) => (await callDatabase("bistro_cancel", { p_visit: token, p_order: id })) === true;
export const askForBill = (token: string) => callDatabase("bistro_ask", { p_visit: token });
