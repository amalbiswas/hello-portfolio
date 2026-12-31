import { inr } from "../../shared/format.ts";
import { blankFields, newBill, type Bill, type Fields } from "./bills.ts";

type Buyer = { name: string; gstin: string; period: string };
type Sample = {
  seller: string; gstin: string; no: string; day: string;
  items: [name: string, qty: number, rate: number][];
  /** Lettering like handwriting. */
  hand?: boolean;
  /** Hides the middle of the bill number. */
  stain?: boolean;
  /** Printed in place of the right total. */
  total?: number;
  /** Printed in place of the client. */
  buyer?: { name: string; gstin: string };
  challan?: boolean;
};

const STEEL = { seller: "Sample Steel Works", gstin: "19AAKFS4821M1ZN" };
const HARDWARE = { seller: "Demo Hardware Stores", gstin: "19BQXPM7015K1Z1" };

/** The made-up bills a visitor can send from the client's page. */
export const SAMPLES: { label: string; sample: Sample }[] = [
  { label: "A clear bill", sample: { ...STEEL, no: "SSW/231", day: "12", items: [["MS angle 50x50", 40, 312], ["Hex bolt M12", 400, 6.5]] } },
  { label: "A stained bill", sample: { ...HARDWARE, no: "DHS/5830", day: "14", items: [["Drill bit set", 8, 685]], stain: true } },
  { label: "Another firm's bill", sample: { ...STEEL, no: "SSW/236", day: "15", items: [["MS plate 6mm", 12, 1450]], buyer: { name: "Example Pumps", gstin: "19AHZPD6643B1Z3" } } },
  { label: "A delivery challan", sample: { ...HARDWARE, no: "88", day: "10", items: [["Boxes of brackets", 12, 0], ["Bags of bolts", 4, 0]], challan: true } },
];

const GST = 18;
const plain = (n: number) => inr(n).replace("₹", "");
const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** What is printed on a made-up bill, and its picture. */
export function drawBill(sample: Sample, client: Buyer): { photo: string; fields: Fields } {
  const buyer = sample.buyer ?? client;
  const taxable = sample.items.reduce((sum, [, qty, rate]) => sum + qty * rate, 0);
  const half = Math.round(taxable * GST / 2) / 100;
  const total = sample.total ?? Math.round(taxable + 2 * half);
  const date = `${client.period}-${sample.day}`;
  const ink = sample.hand ? "#1b2f78" : "#111";
  const font = sample.hand ? "'Bradley Hand', 'Segoe Print', cursive" : "Arial, sans-serif";
  const text = (x: number, y: number, words: string, more = "") => `<text x="${x}" y="${y}" ${more}>${safe(words)}</text>`;
  const right = 'text-anchor="end"', middle = 'text-anchor="middle"', bold = 'font-weight="700"';

  const rows = sample.items.map(([name, qty, rate], i) => {
    const y = 336 + i * 36;
    return text(40, y, name) + text(430, y, String(qty), right) + (sample.challan ? "" : text(550, y, plain(rate), right) + text(680, y, plain(qty * rate), right));
  }).join("");
  const end = 336 + sample.items.length * 36;
  const sums: [string, string][] = [["Taxable Value", plain(taxable)], [`CGST ${GST / 2}%`, plain(half)], [`SGST ${GST / 2}%`, plain(half)], ["Grand Total", plain(total)]];
  const foot = sample.challan ? text(40, end + 20, "Goods sent for job work. Not a sale.")
    : sums.map(([label, amount], i) => text(550, end + 14 + i * 34, label, `${right} ${i === 3 ? bold : ""}`) + text(680, end + 14 + i * 34, amount, `${right} ${i === 3 ? bold : ""}`)).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${Math.round((end + 150) * 1000 / 720)}" viewBox="0 0 720 ${end + 150}" font-family="${font}" font-size="19" fill="${ink}"><rect width="720" height="${end + 150}" fill="#fdfcf8"/>`
    + text(360, 50, sample.seller, `${middle} ${bold} font-size="28"`) + text(360, 78, "12 Sample Road, Kolkata", middle) + text(360, 104, `GSTIN: ${sample.gstin}`, middle)
    + text(360, 142, sample.challan ? "DELIVERY CHALLAN" : "TAX INVOICE", `${middle} ${bold}`)
    + text(40, 184, sample.challan ? "Challan No:" : "Invoice No:") + text(155, 184, sample.no, bold) + text(400, 184, `Date: ${date.split("-").reverse().join("/")}`)
    + text(40, 226, `Bill To: ${buyer.name}`) + text(40, 252, `GSTIN: ${buyer.gstin}`)
    + `<path d="M40 276H680M40 312H680M40 ${end - 16}H680" stroke="#777"/>` + text(40, 301, "Description", bold) + text(430, 301, "Qty", `${right} ${bold}`)
    + (sample.challan ? "" : text(550, 301, "Rate", `${right} ${bold}`) + text(680, 301, "Amount", `${right} ${bold}`)) + rows + foot
    + (sample.stain ? '<ellipse cx="205" cy="178" rx="30" ry="17" fill="#7a5534"/>' : "") + "</svg>";

  return {
    photo: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    fields: { ...blankFields(), seller: sample.seller, gstin: sample.gstin, buyerGstin: buyer.gstin, no: sample.no, date, taxable: String(taxable), cgst: String(half), sgst: String(half), total: String(total) },
  };
}

function seed(id: string, sample: Sample, client: Buyer, change: Partial<Bill> = {}, misread: Partial<Fields> = {}): Bill {
  const { photo, fields } = drawBill(sample, client);
  return { ...newBill(id, photo), state: "read", fields: { ...fields, ...misread }, ...change };
}

/** Bills that are already there when the demo opens, by client. */
export const SEEDS: Record<string, (client: Buyer) => Bill[]> = {
  "Sharma Engineering": (client) => [
    seed("s1", { ...HARDWARE, no: "DHS/5778", day: "07", items: [["Cotton waste", 25, 64], ["Brush 3 inch", 12, 45]], hand: true }, client, { unsure: ["no"] }, { no: "DHS/5718" }),
    seed("s2", { ...STEEL, no: "SSW/214", day: "05", items: [["MS bracket 40mm", 120, 85], ["Hex bolt M12", 400, 6.5]] }, client),
    seed("s3", { ...STEEL, no: "SSW/219", day: "09", items: [["MS plate 5mm", 10, 2450]], total: 29810 }, client),
  ],
  "Sample Foods": (client) => [
    seed("f1", { seller: "Demo Packaging", gstin: "19ABCDE9306Q1ZX", no: "DP/305", day: "03", items: [["Carton box", 200, 21.5], ["Packing tape", 36, 48]] }, client, { state: "approved" }),
    seed("f2", { ...HARDWARE, no: "DHS/5790", day: "11", items: [["Hand gloves", 60, 35]] }, client, { state: "approved" }),
  ],
};
