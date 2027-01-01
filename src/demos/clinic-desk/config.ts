import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Dental Care",
  logoMark: "SD",
  primaryColor: "#0b7566",
  accentColor: "#1fa58a",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  // Not a real UPI handle, so a scanned demo code can't pay anyone.
  upiId: "demo-clinic@example",
};

export const SERVICES = [
  { name: "Root Canal Consult", minutes: 30, fee: 500 },
  { name: "Teeth Cleaning", minutes: 30, fee: 800 },
  { name: "Tooth Pain Check", minutes: 30, fee: 300 },
  { name: "Braces Follow-up", minutes: 30, fee: 400 },
];

export const SLOTS = {
  Morning: ["10:00", "10:30", "11:00", "11:30"],
  Afternoon: ["12:00", "12:30", "14:00", "14:30", "15:00", "15:30"],
  Evening: ["17:00", "17:30", "18:00", "18:30", "19:00", "19:30"],
};
