import { plainDigits } from "../../shared/figures.ts";
import { formatDate } from "../../shared/format.ts";

export const LABELS = {
  seller: "Seller", gstin: "Seller's GSTIN", buyerGstin: "Buyer's GSTIN", no: "Bill number", date: "Bill date",
  taxable: "Taxable value", cgst: "CGST", sgst: "SGST", igst: "IGST", total: "Total",
};
export type Field = keyof typeof LABELS;
export const FIELDS = Object.keys(LABELS) as Field[];
export const MONEY: Field[] = ["taxable", "cgst", "sgst", "igst", "total"];
export type Fields = Record<Field, string>;

export type Bill = {
  id: string;
  photo: string;
  state: "unread" | "read" | "approved";
  isBill: boolean;
  fields: Fields;
  /** Fields the AI wasn't sure of, until staff change or confirm them. */
  unsure: Field[];
  /** The seller's GSTIN as it was read, when look-alike characters were corrected. */
  readAs: string;
  /** Why staff approved it in spite of a warning. */
  note: string;
};

export type Owner = { gstin: string; period: string };
export type Doubt = {
  field: Field | null;
  /** For the staff. */
  why: string;
  /** For the client. Empty when there is nothing to ask. */
  ask: string;
  /** A better photo could settle it. */
  retake: boolean;
  /** Only a reminder. It doesn't hold up the approval. */
  minor?: boolean;
};

export const blankFields = (): Fields => Object.fromEntries(FIELDS.map((f) => [f, ""])) as Fields;
export const newBill = (id: string, photo: string): Bill => ({ id, photo, state: "unread", isBill: true, fields: blankFields(), unsure: [], readAs: "", note: "" });

const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** The last character of a GSTIN is worked out from the first fourteen. */
export function isGstin(gstin: string): boolean {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  const sum = [...gstin.slice(0, 14)].reduce((s, c, i) => {
    const p = CHARS.indexOf(c) * (i % 2 ? 2 : 1);
    return s + Math.floor(p / 36) + (p % 36);
  }, 0);
  return CHARS[(36 - (sum % 36)) % 36] === gstin[14];
}

const TO_DIGIT: Record<string, string> = { O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8" };
const TO_LETTER: Record<string, string> = { 0: "O", 1: "I", 2: "Z", 5: "S", 6: "G", 8: "B" };
/** Swaps look-alikes where a GSTIN always has a digit or a letter, and keeps the result only if it passes the check. */
export function repairGstin(raw: string): string {
  const read = raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (read.length !== 15 || isGstin(read)) return read;
  const fixed = [...read].map((c, i) => {
    if (i < 2 || (i > 6 && i < 11)) return TO_DIGIT[c] ?? c;
    return (i > 1 && i < 7) || i === 11 || i === 13 ? TO_LETTER[c] ?? c : c;
  }).join("");
  return isGstin(fixed) ? fixed : read;
}

/** NaN when it isn't an amount. An empty field counts as nothing. */
export function money(value: string): number {
  const plain = plainDigits(value).replace(/₹|rs\.?|\/-|\s/gi, "");
  if (!plain) return 0;
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN;
}

/** YYYY-MM-DD, also from a date with the day first. Empty when there is no such day. */
export function isoDate(value: string): string {
  const [, y, m, d] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim()) ?? [];
  const [, dd, mm, yy] = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(value.trim()) ?? [];
  if (!y && !dd) return "";
  const iso = y ? `${y}-${m}-${d}` : `${yy.length === 2 ? `20${yy}` : yy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : "";
}

const same = (field: Field, a: string, b: string) =>
  MONEY.includes(field) ? money(a) === money(b) : a.replace(/\s/g, "").toUpperCase() === b.replace(/\s/g, "").toUpperCase();

type Reading = { isBill: boolean; fields: Fields; unclear: Field[] };
function tidy(answer: unknown): Reading {
  const a = (typeof answer === "object" && answer !== null ? answer : {}) as Record<string, unknown>;
  if (typeof a.isBill !== "boolean") throw new Error("Not a reading");
  const fields = blankFields();
  for (const f of FIELDS) fields[f] = typeof a[f] === "string" ? a[f].trim().slice(0, 80) : "";
  fields.date = isoDate(fields.date);
  for (const f of MONEY) if (fields[f] && !Number.isNaN(money(fields[f]))) fields[f] = String(money(fields[f]));
  return { isBill: a.isBill, fields, unclear: Array.isArray(a.unclear) ? FIELDS.filter((f) => (a.unclear as unknown[]).includes(f)) : [] };
}

/** Puts two readings of one photo together. Whatever they disagree on is marked. Throws on an answer that isn't a reading. */
export function fromReadings(answers: unknown): Pick<Bill, "isBill" | "fields" | "unsure" | "readAs"> {
  if (!Array.isArray(answers) || answers.length !== 2) throw new Error("Not two readings");
  const [one, two] = answers.map(tidy);
  const fields = { ...one.fields };
  const unsure = new Set(one.unclear);
  for (const f of FIELDS) if (!same(f, one.fields[f], two.fields[f])) unsure.add(f);

  // A misread GSTIN almost never passes the check, so one that passes settles it.
  const passing = [...new Set([one, two].map((r) => repairGstin(r.fields.gstin)).filter(isGstin))];
  fields.gstin = passing[0] ?? repairGstin(one.fields.gstin);
  if (passing.length === 1) unsure.delete("gstin");
  fields.buyerGstin = [one, two].map((r) => repairGstin(r.fields.buyerGstin)).find(isGstin) ?? repairGstin(one.fields.buyerGstin);
  if (isGstin(fields.buyerGstin)) unsure.delete("buyerGstin");

  const raw = one.fields.gstin.toUpperCase().replace(/[^0-9A-Z]/g, "");
  return { isBill: one.isBill && two.isBill, fields, unsure: FIELDS.filter((f) => unsure.has(f)), readAs: raw && raw !== fields.gstin ? raw : "" };
}

/** Everything to look at before approving. `others` are the same client's other bills. */
export function doubtsOf(bill: Bill, owner: Owner, others: Bill[], today: string): Doubt[] {
  const { fields } = bill;
  const doubts: Doubt[] = [];
  const add = (field: Field | null, why: string, ask = "", more: Partial<Doubt> = {}) => {
    if (!doubts.some((d) => d.field === field && field)) doubts.push({ field, why, ask, retake: false, ...more });
  };
  const unclear = (field: Field, why: string) => add(field, why, `the ${LABELS[field].replace(/^[SBT](?=[a-z])/, (c) => c.toLowerCase())} isn't clear`, { retake: true });

  if (!bill.isBill) {
    add(null, "This looks like a challan, quotation or another paper, not a tax bill.", "this paper doesn't look like a tax bill. Please send the bill for these goods");
    return doubts;
  }
  for (const f of ["seller", "gstin", "buyerGstin", "no", "date", "taxable", "total"] as Field[]) if (!fields[f].trim()) unclear(f, "Couldn't be read. Type it in from the photo.");
  for (const f of bill.unsure) unclear(f, "The AI wasn't sure. Compare it with the photo.");
  if (!isGstin(fields.gstin)) unclear("gstin", "This isn't a valid GSTIN. Compare each character with the photo.");
  if (!isoDate(fields.date)) unclear("date", "There is no such date.");
  for (const f of MONEY) if (Number.isNaN(money(fields[f]))) unclear(f, "This isn't an amount.");

  if (fields.buyerGstin !== owner.gstin) {
    if (isGstin(fields.buyerGstin)) add("buyerGstin", `Made out to another GSTIN. This client's is ${owner.gstin}.`, `it is made out to GSTIN ${fields.buyerGstin}, and yours is ${owner.gstin}. Please ask the seller for a corrected bill`);
    else unclear("buyerGstin", `This doesn't match the client's GSTIN, ${owner.gstin}.`);
  }
  const [taxable, cgst, sgst, igst, total] = MONEY.map((f) => money(fields[f]));
  // Sellers round the total to the nearest rupee.
  if (Math.abs(taxable + cgst + sgst + igst - total) > 1.005) add("total", "The taxable value and GST don't add up to this.", "the amounts don't add up to the total. Please check it with the seller");
  if (Math.abs(cgst - sgst) > 0.015) add("sgst", "CGST and SGST should be the same.", "CGST and SGST are different. Please check it with the seller");

  if (fields.gstin && fields.no && others.some((o) => o.id !== bill.id && o.isBill && o.fields.gstin === fields.gstin && same("no", o.fields.no, fields.no))) {
    add("no", "This seller's bill with this number is already here.", "we already have a bill with this number from this seller. Is this a different one?");
  }
  if (isoDate(fields.date) > today) add("date", "This date hasn't come yet.", "its date hasn't come yet. Please check it with the seller");
  else if (isoDate(fields.date) && !fields.date.startsWith(owner.period)) add("date", "This is from another month.", "", { minor: true });
  if (bill.readAs && isGstin(fields.gstin)) add("gstin", `Read as ${bill.readAs}, then corrected.`, "", { minor: true });
  return doubts;
}

/** Why it can't be approved yet, or "" when it can. */
export function holdUp(bill: Bill, doubts: Doubt[]): string {
  const { no, date, total } = bill.fields;
  if (!no.trim() || !isoDate(date) || !(money(total) > 0) || MONEY.some((f) => Number.isNaN(money(bill.fields[f])))) return "Fill in the bill number, date and amounts first.";
  if (doubts.some((d) => !d.minor) && !bill.note.trim()) return "Correct the marked fields, or write why the bill is fine.";
  return "";
}

/** A message to the client about one bill, or "" when there is nothing to ask. */
export function askMessage(name: string, firm: string, bill: Bill, doubts: Doubt[], link: string): string {
  const asks = doubts.filter((d) => d.ask);
  if (!asks.length) return "";
  const { seller, no, date } = bill.fields;
  const sure = (f: Field) => !asks.some((d) => d.field === f && d.retake);
  const which = bill.isBill && ((no && sure("no") && `bill ${no}`) || (isoDate(date) && sure("date") && `the bill dated ${formatDate(date)}`));
  const from = seller && sure("seller") ? ` from ${seller}` : "";
  const photo = asks.some((d) => d.retake) ? "Please send a clearer photo here" : "You can send it here";
  return `Hello ${name}, this is ${firm}. About ${which || "the photo you sent"}${from}: ${asks.map((d) => d.ask).join("; ")}. ${photo}: ${link}`;
}

const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
/** Text as a formula, so Excel doesn't drop leading zeros, turn 12/26 into a date or run what a bill says. */
const words = (value: string) => value && cell(`="${value.replace(/"/g, '""')}"`);
/** The approved bills as a file for Excel. The first character tells Excel to expect Indian scripts. */
export function toCsv(bills: Bill[]): string {
  const rows = [...bills].sort((a, b) => a.fields.date.localeCompare(b.fields.date)).map(({ fields, note }) =>
    [cell(formatDate(fields.date)), ...[fields.no, fields.seller, fields.gstin, fields.buyerGstin].map(words), ...MONEY.map((f) => money(fields[f]).toFixed(2)), words(note)].join(","));
  return `\uFEFF${[["Date", "Bill number", "Seller", "Seller GSTIN", "Buyer GSTIN", "Taxable value", "CGST", "SGST", "IGST", "Total", "Note"].join(","), ...rows].join("\r\n")}`;
}
