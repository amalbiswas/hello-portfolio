import { hasFigure, isUnit, UNITS, type Unit } from "../../shared/figures.ts";
import { addDays, addMonths } from "../../shared/format.ts";
import { matches } from "../../shared/localStore.ts";
import { LANGUAGES, MAX_AMOUNT, REPLY_KINDS, WHENS } from "./config.ts";
import { isDay, type Language } from "./logic.ts";

export const SAMPLE_REPLY = "Sorry bhai, party ka payment late hua. Friday tak 1 lakh bhej dunga, baaki next month.";

export type ReplyKind = (typeof REPLY_KINDS)[number];
type When = (typeof WHENS)[number];

type Read = { kind: ReplyKind; detail: string; said: string; when: When; number: number; month: number; amount: string; unit: Unit; also: boolean; language: Language; answer: string };
export type Draft = { kind: ReplyKind; text: string; by: string; amount: number; checks: string[]; answer: string; language: Language };

/** The date a buyer means, or "" when it can't be worked out. The AI only picks the words apart. */
export function dateOf(when: When, number: number, month: number, today: string): string {
  if (when === "today") return today;
  if (when === "tomorrow") return addDays(today, 1);
  if (when === "after tomorrow") return addDays(today, 2);
  if (when === "days") return number >= 1 && number <= 180 ? addDays(today, number) : "";
  if (when === "month end") return addDays(addMonths(`${today.slice(0, 8)}01`, 1), -1);
  if (when === "weekday" && number >= 1 && number <= 7) {
    // Sunday is 0 in JavaScript. The same weekday as today means next week.
    return addDays(today, (number - new Date(today).getUTCDay() + 6) % 7 + 1);
  }
  if (when === "date") {
    for (let ahead = 0; ahead <= 12; ahead++) {
      const start = addMonths(`${today.slice(0, 8)}01`, ahead);
      const day = `${start.slice(0, 8)}${String(number).padStart(2, "0")}`;
      if (isDay(day) && day >= today && (!month || Number(day.slice(5, 7)) === month)) return day;
    }
  }
  return "";
}

const oneOf = (list: readonly string[]) => (v: unknown) => typeof v === "string" && list.includes(v);

/** Turns the AI's answer into a form for the owner to check. */
export function draftFrom(reply: unknown, message: string, today: string): Draft {
  const text = "string";
  const fits = matches(reply, { kind: oneOf(REPLY_KINDS), detail: text, said: text, when: oneOf(WHENS), number: Number.isInteger, month: Number.isInteger, amount: text, unit: isUnit, also: "boolean", language: oneOf(LANGUAGES), answer: text });
  if (!fits) throw new Error("The AI sent an answer this page can't use");
  const read = reply as Read;
  const promise = read.kind === "promise";
  const by = promise ? dateOf(read.when, read.number, read.month, today) : "";
  const said = read.said.trim();
  const quoted = said && message.toLowerCase().includes(said.toLowerCase()) ? `They wrote "${said.slice(0, 80)}". ` : "";

  const figure = Number(read.amount.replace(/,/g, "")) || 0;
  const amount = Math.round(figure * UNITS[read.unit]);
  // An amount that isn't in the message was made up.
  const real = amount > 0 && amount <= MAX_AMOUNT && (hasFigure(message, figure) || hasFigure(message, amount));
  return {
    kind: read.kind,
    text: read.detail.trim().slice(0, 120),
    by,
    // With "paid 60,000, rest on the 12th" the amount is the part already paid, not the promise.
    amount: real && ((promise && !read.also) || read.kind === "paid") ? amount : 0,
    language: read.language,
    answer: read.kind === "unclear" ? "" : read.answer,
    checks: [
      promise && (by ? `${quoted}Check that the date ${real && !read.also ? "and the amount belong together" : "is right"}.` : `${quoted}That isn't an exact date. Put in the date you expect, or choose "Asked for more time".`),
      by !== "" && (read.when === "date" || read.when === "days") && !hasFigure(message, read.number) && "The date isn't written in figures.",
      promise && read.also && "They also say some money is already paid. Check your bank.",
      read.kind === "paid" && "This is only what they say. Check your bank before you record any money.",
      read.kind === "unclear" && "This doesn't say anything clear about the payment.",
    ].filter((check) => check !== false),
  };
}

/** The AI's answer, if it still fits what the owner saved. The app's own message is better once there is a date, but a loose promise saved as a delay still needs the question. */
export const answerFor = (draft: Draft, kind: ReplyKind) => (kind !== "promise" && (kind === draft.kind || (kind === "time" && draft.kind === "promise" && !draft.by)) ? draft.answer : "");
