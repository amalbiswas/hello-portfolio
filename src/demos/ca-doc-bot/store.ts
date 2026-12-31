import { todayInIndia } from "@/shared/format";
import { createLocalStore, matches, parseAs } from "@/shared/localStore";
import { FIELDS, type Bill } from "./bills";
import { FILINGS } from "./config";
import { sampleClients, type Client } from "./logic";

const oneOf = (list: readonly string[]) => (v: unknown) => typeof v === "string" && list.includes(v);
const BILL = {
  id: "string" as const, state: oneOf(["unread", "read", "approved"]), isBill: "boolean" as const, readAs: "string" as const, note: "string" as const, unsure: [oneOf(FIELDS)] as [(v: unknown) => boolean],
  photo: (v: unknown) => typeof v === "string" && /^data:image\/(jpeg;base64|svg\+xml),/.test(v), fields: Object.fromEntries(FIELDS.map((f) => [f, "string" as const])),
};

export const store = createLocalStore<Client[]>(
  "ca-doc-bot-demo",
  parseAs<Client[]>([{
    id: "string", name: "string", gstin: "string", period: (v: unknown) => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v),
    filing: oneOf(Object.keys(FILINGS)), filed: "boolean", remindedOn: (v: unknown) => v === undefined || (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v)),
    uploads: [{
      doc: oneOf(Object.values(FILINGS).flat()), file: "string", size: "number", at: (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v)),
      bill: (v: unknown) => v === undefined || matches(v, BILL),
    }],
  }]),
  () => sampleClients(todayInIndia()),
);

export const changeClient = (id: string, change: (client: Client) => Client) => store.update((all) => all.map((c) => (c.id === id ? change(c) : c)));

/** Changes one bill in the latest data. Does nothing if the bill was removed meanwhile. */
export const changeBill = (id: string, change: Partial<Bill>) =>
  store.update((all) => all.map((c) => (c.uploads.some((u) => u.bill?.id === id) ? { ...c, uploads: c.uploads.map((u) => (u.bill?.id === id ? { ...u, bill: { ...u.bill, ...change } } : u)) } : c)));

export const removeBill = (id: string) => store.update((all) => all.map((c) => ({ ...c, uploads: c.uploads.filter((u) => u.bill?.id !== id) })));

/** Every bill of the same client, in any month. */
export const billsOf = (clients: Client[], gstin: string) => clients.filter((c) => c.gstin === gstin).flatMap((c) => c.uploads.flatMap((u) => u.bill ?? []));
