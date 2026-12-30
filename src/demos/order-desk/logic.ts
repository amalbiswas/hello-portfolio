import { PAPER_STATES, STAGES, type Mode, type PaperState } from "./config.ts";

export type Order = {
  id: string;
  mode: Mode;
  buyer: string;
  item: string;
  quantity: string;
  poNumber: string;
  /** YYYY-MM-DD */
  due: string;
  stage: string;
  papers: { name: string; state: PaperState }[];
  /** Internal only: why goods left with papers missing. */
  dispatchReason?: string;
};

export type Orders = Record<Mode, Order[]>;

export function todayInIndia(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDate(iso: string): string {
  return iso.split("-").reverse().join("/");
}

export function hasLeft(order: Order): boolean {
  return order.stage === "Dispatched" || order.stage === "Delivered";
}

export function isLate(order: Order, today: string): boolean {
  return order.due < today && !hasLeft(order);
}

export function missingPapers(order: Order): string[] {
  return order.papers.filter((p) => p.state === "Needed").map((p) => p.name);
}

/** Returns null when the move is not allowed, such as dispatching with papers missing and no reason. */
export function moveTo(order: Order, stage: string, reason = ""): Order | null {
  if (!STAGES[order.mode].includes(stage)) return null;
  const moved: Order = { ...order, stage };
  if (!hasLeft(moved)) {
    delete moved.dispatchReason;
  } else if (!hasLeft(order) && missingPapers(order).length > 0) {
    if (!reason.trim()) return null;
    moved.dispatchReason = reason.trim();
  }
  return moved;
}

export function buyerView(order: Order) {
  return {
    id: order.id,
    mode: order.mode,
    item: order.item,
    quantity: order.quantity,
    stage: order.stage,
    due: order.due,
    readyPapers: order.papers.filter((p) => p.state === "Ready").map((p) => p.name),
  };
}

export function nextId(orders: Order[]): string {
  return `ORD-${Math.max(1000, ...orders.map((o) => Number(o.id.slice(4)))) + 1}`;
}

function isDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

function isOrder(value: unknown, mode: Mode): value is Order {
  const o = value as Order | null;
  return (
    !!o &&
    o.mode === mode &&
    [o.buyer, o.item, o.quantity, o.poNumber].every((text) => typeof text === "string") &&
    /^ORD-\d+$/.test(o.id) &&
    isDate(o.due) &&
    STAGES[mode].includes(o.stage) &&
    (o.dispatchReason === undefined || typeof o.dispatchReason === "string") &&
    Array.isArray(o.papers) &&
    o.papers.every((p) => typeof p?.name === "string" && PAPER_STATES.includes(p.state))
  );
}

export function parseSaved(raw: string | null): Orders | null {
  try {
    const saved = JSON.parse(raw ?? "null");
    const valid = (["manufacturer", "wholesaler"] as const).every(
      (mode) => Array.isArray(saved?.[mode]) && saved[mode].every((o: unknown) => isOrder(o, mode)),
    );
    return valid ? saved : null;
  } catch {
    return null;
  }
}
