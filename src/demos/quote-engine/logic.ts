import { addDays, formatDate, inr } from "../../shared/format.ts";
import { PRESETS } from "./config.ts";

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
