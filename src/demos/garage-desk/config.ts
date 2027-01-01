import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Garage",
  logoMark: "SG",
  primaryColor: "#f2c230",
  accentColor: "#f2c230",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  // Not a real UPI handle, so a scanned demo code can't pay anyone.
  upiId: "demo-garage@example",
};

export const BAYS = 6;
export const CORNERS = ["Front left", "Front right", "Rear left", "Rear right"];
export const DAMAGES = ["None", "Scratch", "Dent", "Crack"] as const;

/** Repairs that can be added with one tap. Prices are before GST. */
export const REPAIRS: [string, number][] = [
  ["Full service with oil change", 3500], ["Front brake pads", 2400], ["Clutch plate set", 7800], ["Battery", 5200],
  ["Wheel alignment and balancing", 1200], ["AC gas refill", 1800], ["Dent repair and paint, one panel", 3200], ["Wiper blades", 650],
];

export const MAX_ITEMS = 12;
export const MAX_PRICE = 500000;
export const SERVICE_MONTHS = 6;
export const SERVICE_KM = 5000;
