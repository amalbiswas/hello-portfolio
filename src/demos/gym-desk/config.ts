import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Fitness Club",
  logoMark: "SF",
  primaryColor: "#ffcf1f",
  accentColor: "#d4343c",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  // Not a real UPI handle, so a scanned demo code can't pay anyone.
  upiId: "demo-gym@example",
};

export const PLANS = {
  Monthly: { months: 1, fee: 1200 },
  Quarterly: { months: 3, fee: 3200 },
  Yearly: { months: 12, fee: 11000 },
};

export type Plan = keyof typeof PLANS;

/** Members can pay again this many days before the plan runs out. */
export const REMIND_DAYS = 5;

export const TIMES = ["06:00", "07:00", "08:00", "09:00", "10:00", "16:00", "17:00", "18:00", "19:00", "20:00"];
export const MAX_PLACES = 20;
