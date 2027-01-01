import { createLocalStore, matches, parseAs } from "@/shared/localStore";
import { putTicket, sampleCafe, type Cafe, type Ticket } from "./logic";
import { ITEM, LINE } from "./shared";

export type Toast = (text: string, undo?: () => void) => void;

const isDate = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));

export const store = createLocalStore<Cafe>(
  "bistro-beep-demo",
  parseAs<Cafe>({
    menu: [ITEM], tables: "number", gst: "boolean", service: ["number"], asks: [{ table: "number", online: "boolean" }],
    tickets: [{ id: "string", table: "number", at: isDate, lines: [LINE], note: "string", state: (v) => ["New", "Cooking", "Ready"].includes(v as string), online: "boolean" }],
    bills: [{ no: "number", table: "number", at: isDate, lines: [LINE], gst: "boolean", service: "boolean", paid: (v) => v === "Cash" || v === "UPI" }],
    share: (v) => v === null || matches(v, { staff: "string", seats: ["string"], at: isDate }),
  }),
  sampleCafe,
);

/** Saves a ticket, and returns the way to take the change back. */
export function save(ticket: Ticket, before: Ticket): () => void {
  store.update((cafe) => putTicket(cafe, ticket));
  return () => store.update((cafe) => putTicket(cafe, before));
}
