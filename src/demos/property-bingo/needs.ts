import { matches } from "../../shared/localStore.ts";
import { indianMobile } from "../../shared/whatsapp.ts";
import { FEATURES, KINDS, MAX_PRICE, UNITS } from "./config.ts";
import { sameArea, type Needs } from "./logic.ts";

export const SAMPLE_MESSAGE = "Hi, looking for 2 bhk on rent near Salt Lake, max 25k. Need lift n parking. Family of 4, moving in Feb. Anjali";

type Read = { deal: string; kind: string; bhk: number[]; areas: string[]; must: string[]; amount: string; unit: keyof typeof UNITS; sqft: string; name: string; phone: string; note: string };
export type Draft = { name: string; phone: string; note: string; needs: Needs; checks: string[] };

export const NO_NEEDS: Needs = { deal: "Rent", kind: "", bhk: [], sqft: 0, areas: [], budget: 0, must: [] };

/** Turns the AI's answer into a form for the broker to check, or null when the message doesn't ask for a property. */
export function draftFrom(answer: unknown, message: string): Draft | null {
  const text = "string";
  const fits = matches(answer, { deal: text, kind: text, bhk: ["number"], areas: [text], must: [text], amount: text, unit: (v) => typeof v === "string" && Object.hasOwn(UNITS, v), sqft: text, name: text, phone: text, note: text });
  if (!fits) throw new Error("The AI sent an answer this page can't use");
  const read = answer as Read;
  // Hindi and Bengali digits count as figures too.
  const said = message.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6)).replace(/(\d),(?=\d)/g, "$1");
  const inMessage = (figure: number) => new RegExp(`(?<![\\d.])${String(figure).replace(".", "\\.")}(?!\\d|\\.\\d)`).test(said);

  const deal = read.deal === "Buy" ? "Sale" : "Rent";
  const figure = Number(read.amount.replace(/,/g, "")) || 0;
  const amount = Math.round(figure * UNITS[read.unit]);
  const budget = amount > 0 && amount <= MAX_PRICE ? amount : 0;
  const needs: Needs = {
    deal,
    kind: KINDS.find((k) => k === read.kind) ?? "",
    bhk: [...new Set(read.bhk)].filter((n) => Number.isInteger(n) && n >= 1 && n <= 5).toSorted((a, b) => a - b),
    sqft: Math.min(100_000, Math.max(0, Math.round(Number(read.sqft.replace(/,/g, "")) || 0))),
    areas: [...new Set(read.areas.map((a) => a.trim().slice(0, 40)).filter(Boolean))].slice(0, 5),
    budget,
    must: FEATURES.filter((f) => read.must.includes(f)),
  };
  if (!needs.kind && !needs.bhk.length && !needs.areas.length && !budget && !needs.sqft) return null;

  const unusual = budget > 0 && (deal === "Rent" ? budget < 1000 || budget > 1_000_000 : budget < 200_000);
  const heard = needs.areas.filter((area) => !sameArea(message, area));
  const phone = indianMobile(read.phone);
  return {
    name: read.name.trim().slice(0, 60),
    phone: phone && said.replace(/\D/g, "").includes(phone.slice(2)) ? phone.slice(2) : "",
    note: read.note.trim().slice(0, 200),
    needs,
    checks: [
      !["Rent", "Buy"].includes(read.deal) && "The message doesn't say rent or buy.",
      !budget && "No clear budget in the message.",
      budget > 0 && !inMessage(figure) && !inMessage(budget) && "The budget isn't written in these figures.",
      unusual && `The budget looks unusual for ${deal === "Rent" ? "a rent" : "a purchase"}.`,
      !needs.areas.length && "No area in the message.",
      heard.length > 0 && `Check the spelling of ${heard.join(" and ")}.`,
    ].filter((check) => check !== false),
  };
}
