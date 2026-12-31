import { matches } from "../../shared/localStore.ts";
import { indianMobile } from "../../shared/whatsapp.ts";
import { PRESETS, UNITS } from "./config.ts";
import { blankQuote, isGstin, type Item, type Quote } from "./logic.ts";

export const SAMPLE_ENQUIRY = `Good morning, pls send rate for
- SS 304 flange 4 inch, 2 dozen
- MS bracket 500 nos
- hex bolt M12 x 50, 300 nos
Need delivery in 10 days. Thanks
Priya Nair, Demo Fabricators`;

type Read = Pick<Quote, "client" | "company" | "phone" | "gstin" | "delivery"> & {
  items: { savedPart: number; description: string; qty: string; unit: string; check: string }[];
};

/**
 * Turns the AI's answer into a new quotation, or null when nothing was ordered.
 * The AI only says what was asked for. Rates and HSN codes come from the saved parts, and doubtful items carry a check.
 */
export function quoteFromEnquiry(answer: unknown, message: string, today: string, sellerGstin: string): Quote | null {
  const fits = matches(answer, {
    client: "string", company: "string", phone: "string", gstin: "string", delivery: "string",
    items: [{ savedPart: "number", description: "string", qty: "string", unit: "string", check: "string" }],
  });
  if (!fits) throw new Error("The AI sent an answer this page can't use");
  const read = answer as Read;
  if (read.items.length === 0) return null;

  const plain = message.replace(/(\d),(?=\d)/g, "$1");
  const items = read.items.slice(0, 20).map((asked, i): Item => {
    const part = PRESETS[asked.savedPart - 1];
    const qty = Number(asked.qty) > 0 ? String(Number(asked.qty)) : "";
    const checks = [
      asked.check.trim().slice(0, 120).replace(/^./, (first) => first.toUpperCase()).replace(/[^.?!]$/, "$&."),
      !part && "Not in your saved parts, so add a rate.",
      !qty && "No clear quantity in the message.",
      qty && !new RegExp(`(?<![\\d.])${qty.replace(".", "\\.")}(?![\\d]|\\.\\d)`).test(plain) && `The message doesn't say ${qty} in figures.`,
      part && asked.unit !== part.unit && `Asked for in ${asked.unit}, but your rate is per ${part.unit}.`,
    ];
    return {
      id: i + 1,
      description: part?.description ?? asked.description.trim().slice(0, 80),
      hsn: part?.hsn ?? "",
      qty,
      unit: part?.unit ?? (UNITS.includes(asked.unit) ? asked.unit : UNITS[0]),
      rate: part?.rate ?? "",
      check: checks.filter(Boolean).join(" "),
    };
  });

  const gstin = read.gstin.toUpperCase().replace(/\s/g, "");
  const known = isGstin(gstin) && message.toUpperCase().includes(gstin);
  const phone = indianMobile(read.phone);
  return {
    ...blankQuote(today),
    client: read.client.trim().slice(0, 80),
    company: read.company.trim().slice(0, 80),
    phone: phone && message.replace(/\D/g, "").includes(phone.slice(2)) ? phone.slice(2) : "",
    gstin: known ? gstin : "",
    interState: known && gstin.slice(0, 2) !== sellerGstin.slice(0, 2),
    delivery: read.delivery.trim().slice(0, 80),
    items,
  };
}
