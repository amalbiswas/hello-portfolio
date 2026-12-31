import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand = {
  companyName: "Sample Precision Works",
  logoMark: "SP",
  primaryColor: "#2563eb",
  accentColor: "#d97706",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
};

export const UNITS = ["Nos", "Kg", "Sq.ft", "Job"];

export const PRESETS = [
  { description: "SS 304 Flange, 4 inch", hsn: "7307", qty: "100", unit: "Nos", rate: "400" },
  { description: "Laser Cutting Job, 6 mm MS", hsn: "9988", qty: "1", unit: "Job", rate: "8500" },
  { description: "MS Mounting Bracket", hsn: "7326", qty: "250", unit: "Nos", rate: "65" },
  { description: "Machined Shaft, EN8", hsn: "8483", qty: "40", unit: "Nos", rate: "720" },
];

/** The longest enquiry, in characters, that the AI is asked to read. */
export const MAX_MESSAGE = 1500;
