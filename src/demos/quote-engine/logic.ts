import { addDays, formatDate, inr } from "../../shared/format.ts";
import { PRESETS, SAMPLE_ENQUIRY } from "./config.ts";

/** Quantity and rate stay as typed, so half-typed numbers survive. `check` says what a person must confirm on an item the AI read. */
export type Item = { id: number; description: string; hsn: string; qty: string; unit: string; rate: string; check?: string };

export type Quote = {
  number: string;
  date: string;
  client: string;
  company: string;
  phone: string;
  gstin: string;
  items: Item[];
  interState: boolean;
  validDays: string;
  delivery: string;
};

export const STATUSES = ["Draft", "Sent", "Approved", "Change asked"] as const;
/** A quotation on the desk. `message` is the enquiry it came from. */
export type Job = Quote & { status: (typeof STATUSES)[number]; message: string };
export type Enquiry = { id: number; from: string; about: string; message: string };
export type Desk = { enquiries: Enquiry[]; quotes: Job[] };

export function nextNumber(quotes: Quote[]): string {
  return `QT-${String(Math.max(100, ...quotes.map((q) => Number(q.number.slice(3)))) + 1).padStart(4, "0")}`;
}

export function blankQuote(today: string): Quote {
  return {
    number: "QT-0108", date: today, client: "", company: "", phone: "", gstin: "",
    items: [], interState: false, validDays: "15", delivery: "",
  };
}

export function sampleQuote(today: string): Quote {
  return {
    ...blankQuote(today),
    number: "QT-0107", client: "R. Sharma", company: "Sample Engineering Works", gstin: "19BBBBB1111B1Z6",
    items: [{ id: 1, ...PRESETS[0] }], delivery: "7 working days",
  };
}

/** Made-up buyers and enquiries, newest first. */
export function sampleDesk(today: string): Desk {
  const old = (number: string, ago: number, company: string, status: Job["status"], ...parts: [preset: number, qty: string][]): Job => ({
    ...blankQuote(today), number, date: addDays(today, -ago), company, status, message: "", delivery: "10 working days",
    items: parts.map(([preset, qty], i) => ({ id: i + 1, ...PRESETS[preset], qty })),
  });
  return {
    enquiries: [
      { id: 1, from: "Demo Fabricators", about: "Flanges, brackets and bolts", message: SAMPLE_ENQUIRY },
      { id: 2, from: "Example Auto Parts", about: "Machined shafts", message: "Hello, please quote 60 nos EN8 machined shaft and 2 laser cutting jobs in 6 mm MS. Delivery in two weeks.\nArun, Example Auto Parts" },
    ],
    quotes: [
      { ...sampleQuote(today), status: "Sent", message: "" },
      old("QT-0106", 2, "Demo Pumps & Valves", "Approved", [2, "500"], [3, "80"]),
      old("QT-0105", 4, "Example Agro Machines", "Sent", [1, "3"]),
    ],
  };
}

function positive(text: string): number {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function paise(item: Item): number {
  return Math.round(positive(item.qty) * positive(item.rate) * 100);
}

export function amount(item: Item): number {
  return paise(item) / 100;
}

/** Adds up in paise so that rounding errors can't creep in. */
export function totals(quote: Quote) {
  const subtotal = quote.items.reduce((sum, item) => sum + paise(item), 0);
  const taxes = (quote.interState ? [["IGST 18%", 18]] as const : [["CGST 9%", 9], ["SGST 9%", 9]] as const).map(
    ([label, percent]) => ({ label, paise: Math.round((subtotal * percent) / 100) }),
  );
  return {
    subtotal: subtotal / 100,
    taxes: taxes.map((tax) => ({ label: tax.label, amount: tax.paise / 100 })),
    total: taxes.reduce((sum, tax) => sum + tax.paise, subtotal) / 100,
  };
}

export function validUntil(quote: Quote): string {
  return formatDate(addDays(quote.date, Math.min(Math.floor(positive(quote.validDays)), 365)));
}

export function isGstin(text: string): boolean {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(text);
}

export function quoteMessage(quote: Quote, seller: string): string {
  const { subtotal, taxes, total } = totals(quote);
  return [
    `Hello${quote.client.trim() && ` ${quote.client.trim()}`}, here is quotation ${quote.number} from ${seller}.`,
    "",
    ...quote.items.filter((i) => paise(i) > 0).map(
      (i) => `${i.description.trim() || "Item"}: ${positive(i.qty)} ${i.unit} x ${inr(positive(i.rate))} = ${inr(amount(i))}`,
    ),
    "",
    `Subtotal: ${inr(subtotal)}`,
    ...taxes.map((tax) => `${tax.label}: ${inr(tax.amount)}`),
    `*Total: ${inr(total)}*`,
    "",
    ...(quote.delivery.trim() ? [`Delivery: ${quote.delivery.trim()}`] : []),
    `Valid until ${validUntil(quote)}`,
  ].join("\n");
}
