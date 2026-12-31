import { todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs } from "@/shared/localStore";
import { ANSWERS, KINDS } from "./config";
import { sampleDesk, type Desk } from "./logic";

const isDay = (v: unknown) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v);
const oneOf = (list: readonly string[]) => (v: unknown) => typeof v === "string" && list.includes(v);
export const isAnswers = (v: unknown) => typeof v === "object" && v !== null && Object.values(v).every(oneOf(ANSWERS));
export const isPhoto = (v: unknown) => typeof v === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(v);

/** The pictures of the sample places are made with AI, and always say so. */
export const isSamplePicture = (v: unknown) => typeof v === "string" && /^\/homes\/[1-9]\.webp$/.test(v);
export const SAMPLE_LABEL = "Sample picture, made with AI";

export const store = createLocalStore<Desk>(
  "property-bingo-demo",
  parseAs<Desk>({
    customers: [{
      id: "number", name: "string", phone: "string", note: "string", answers: isAnswers, ignored: ["string"], done: "boolean", words: (v) => v === undefined || typeof v === "string",
      needs: { deal: oneOf(["Rent", "Sale"]), kind: oneOf(["", ...KINDS]), bhk: ["number"], sqft: "number", areas: ["string"], budget: "number", must: ["string"] },
      links: [{ token: "string", sharedAt: (v) => typeof v === "string" && !Number.isNaN(Date.parse(v)) }],
      visits: [{ id: "number", placeId: "number", date: isDay, time: (v) => typeof v === "string" && /^\d\d:\d\d$/.test(v), outcome: oneOf(["", ...ANSWERS]) }],
    }],
    places: [{
      id: "number", title: "string", deal: oneOf(["Rent", "Sale"]), kind: oneOf(KINDS), bhk: "number", sqft: "number", area: "string", price: "number", features: ["string"],
      photo: (v) => v === "" || isPhoto(v) || isSamplePicture(v), owner: "string", ownerPhone: "string", address: "string", confirmedOn: isDay, open: "boolean",
    }],
    dues: [{ id: "number", from: oneOf(["Owner", "Customer"]), name: "string", phone: "string", place: "string", amount: "number", due: isDay, paid: "boolean" }],
  }),
  () => sampleDesk(todayInIndia()),
);

export type Toast = (text: string, undo?: () => void) => void;

/** Changes one customer or place in the latest data, and returns the way to take it back. */
export function edit<K extends "customers" | "places">(list: K, id: number, change: Partial<Desk[K][number]>): () => void {
  let before: Desk["customers" | "places"][number] | undefined;
  store.update((desk) => {
    before = desk[list].find((item) => item.id === id);
    return { ...desk, [list]: desk[list].map((item) => (item.id === id ? { ...item, ...change } : item)) };
  });
  return () => store.update((desk) => ({ ...desk, [list]: desk[list].map((item) => (item.id === id && before ? before : item)) }));
}

