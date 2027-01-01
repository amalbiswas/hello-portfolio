import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand = {
  companyName: "Sample Precision",
  logoMark: "SP",
  primaryColor: "#00bfff",
  accentColor: "#7ee2a8",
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

export const SAMPLE_ENQUIRY = `Good morning, pls send rate for
- SS 304 flange 4 inch, 2 dozen
- MS bracket 500 nos
- hex bolt M12 x 50, 300 nos
Need delivery in 10 days. Thanks
Priya Nair, Demo Fabricators`;
