import { todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs } from "@/shared/localStore";
import { LANGUAGES } from "./config";
import { ENTRY_KINDS, isDay, sampleDesk, type Bill, type Desk } from "./logic";

const oneOf = (list: readonly string[]) => (v: unknown) => typeof v === "string" && list.includes(v);
const dayOrEmpty = (v: unknown) => v === "" || isDay(v);
const amount = (v: unknown) => typeof v === "number" && v >= 0;

export const store = createLocalStore<Desk>(
  "dues-diplomat-demo",
  parseAs<Desk>({
    firm: { small: "boolean", trader: "boolean", udyamOn: dayOrEmpty },
    buyers: [{ id: "number", name: "string", contact: "string", phone: "string", language: oneOf(LANGUAGES) }],
    bills: [{
      id: "number", buyerId: "number", no: "string", amount, delivered: isDay, days: amount, written: "boolean", proof: "string",
      log: [{ id: "number", on: isDay, kind: oneOf(ENTRY_KINDS), text: "string", by: dayOrEmpty, amount, closed: dayOrEmpty }],
    }],
  }),
  () => sampleDesk(todayInIndia()),
);

/** Changes one bill in the latest data. */
export const edit = (id: number, change: (bill: Bill) => Partial<Bill>) =>
  store.update((desk) => ({ ...desk, bills: desk.bills.map((b) => (b.id === id ? { ...b, ...change(b) } : b)) }));
