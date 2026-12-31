import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Coaching Centre",
  logoMark: "SC",
  primaryColor: "#075985",
  accentColor: "#d9480f",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  // Not a real UPI handle, so a scanned demo code can't pay anyone.
  upiId: "demo-coaching@example",
};

export const RULES = {
  /** Absent this many classes in a row. */
  absences: 2,
  /** Or present at less than this share of the recent classes. */
  attendance: 0.75,
  recent: 8,
  fewest: 4,
  /** The latest test is this many percentage points below the ones before it. */
  drop: 15,
  feeDays: 7,
  /** Days a student stays off the list after the teacher has spoken to the parent. */
  quiet: 7,
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MAX_FEE = 100000;
export const MAX_MARKS = 1000;
