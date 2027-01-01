import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand = {
  companyName: "Sample Engineering Works",
  logoMark: "SE",
  primaryColor: "#14294b",
  accentColor: "#8a6a12",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
};

/**
 * RBI's Bank Rate from each date, oldest first. Legal interest is three times this.
 * shortcut: typed in by hand, so add a line whenever RBI changes the rate. Checked on 31 December 2026 at rbi.org.in.
 */
export const BANK_RATES = [
  ["2023-02-08", 6.75], ["2025-02-07", 6.5], ["2025-04-09", 6.25], ["2025-06-06", 5.75], ["2025-12-05", 5.5], ["2026-10-07", 5.75], ["2026-12-04", 6.25],
] as const;

export const RULES = {
  /** MSMED Act 2006, section 15: the longest wait a written agreement can give. */
  longest: 45,
  /** Section 2(b): the wait when nothing is agreed in writing, and the time a buyer has to object in writing. */
  unwritten: 15,
  /** Days overdue before firm wording is offered. */
  firm: 15,
  /** Days before the due date when a bill comes on the list. */
  soon: 3,
  /** Days to wait for an answer after sending a message. */
  rest: 3,
  /** Days given to pay in a firm message. */
  deadline: 7,
};

export const LANGUAGES = ["English", "Hindi", "Bengali"] as const;
export const TONES = ["Gentle", "Clear", "Firm"] as const;
export const MAX_AMOUNT = 1_000_000_000;

/** What a buyer's reply can be, and how it can name a date. The server uses these too. */
export const REPLY_KINDS = ["problem", "paid", "promise", "time", "unclear"] as const;
export const WHENS = ["none", "today", "tomorrow", "after tomorrow", "days", "weekday", "date", "month end", "loose"] as const;
