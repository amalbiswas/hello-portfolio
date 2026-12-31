import { addDays, formatDate, inr } from "../../shared/format.ts";
import { LINK_HOURS } from "./config.ts";

/** The signature is an SVG path. It is empty when the receiver signed only on paper. */
export type Proof = { at: string; received: number; note: string; receiver: string; signature: string; photo: string };
/** What the driver may see. The freight stays with the office. */
export type Load = { lr: number; origin: string; destination: string; customer: string; vehicle: string; goods: string; packages: number };
/** The token opens the trip in the shared database. It is empty until the driver's link is made. */
export type Trip = Load & { id: number; freight: number; due: string; token: string; sharedAt: string; proof: Proof | null; settled: boolean; billed: boolean };

export const STATUSES = ["Ready to bill", "Needs a call", "Waiting for proof", "Billed"] as const;
export type Status = (typeof STATUSES)[number];

/** Anything short or damaged waits until the office has settled it with the customer. */
export function status(trip: Trip): Status {
  if (!trip.proof) return "Waiting for proof";
  if (trip.billed) return "Billed";
  return isClean(trip, trip.proof) || trip.settled ? "Ready to bill" : "Needs a call";
}

export function isClean(load: Load, proof: Pick<Proof, "received" | "note">): boolean {
  return proof.received === load.packages && !proof.note;
}

/** "2 of 48 short", "Damage reported" or both. */
export function problem(load: Load, proof: Proof): string {
  const short = load.packages - proof.received;
  if (!short) return proof.note ? "Damage reported" : "";
  return `${short} of ${load.packages} short`;
}

export function freightIn(trips: Trip[], wanted: Status): number {
  return trips.filter((t) => status(t) === wanted).reduce((sum, t) => sum + t.freight, 0);
}

export function linkOpen(trip: Trip, now = Date.now()): boolean {
  return !!trip.token && !trip.proof && now - Date.parse(trip.sharedAt) < LINK_HOURS * 3600000;
}

/** Leaves the trip alone when it already has a proof, or the count can't be right. */
export function deliver(trip: Trip, proof: Proof): Trip {
  if (trip.proof || proof.received < 0 || proof.received > trip.packages) return trip;
  return { ...trip, proof };
}

export function driverMessage(trip: Trip, company: string, link: string): string {
  return `${company}: LR ${trip.lr}, ${trip.origin} to ${trip.destination}, ${trip.packages} packages for ${trip.customer}. When you deliver, open this link and photograph the signed slip: ${link}`;
}

export function billMessage(trip: Trip, proof: Proof, company: string): string {
  const missing = problem(trip, proof);
  return (
    `Hello ${trip.customer}, LR ${trip.lr} from ${trip.origin} reached you on ${deliveredOn(proof)}. ` +
    `${proof.receiver} received ${proof.received} of ${trip.packages} packages${missing ? " and we have settled the shortage or damage with you" : ""}. ` +
    `Freight due: ${inr(trip.freight)}. The signed proof is with us. ${company}`
  );
}

const inIndia = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...options });

export function deliveredOn({ at }: { at: string }): string {
  return inIndia({ day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(at));
}

export function deliveredAt({ at }: { at: string }): string {
  return `${deliveredOn({ at })}, ${inIndia({ hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(at)).toUpperCase()}`;
}

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A drawn delivery slip, so nobody needs a real one to try the demo. */
export function sampleSlip(load: Load, received = load.packages): string {
  const row = (y: number, name: string, value: string | number) => `<text x="60" y="${y}" fill="#555">${name}</text><text x="230" y="${y}" font-weight="700">${escape(String(value))}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100"><rect width="900" height="1100" fill="#6d6257"/><g transform="rotate(-2 450 550)"><rect x="70" y="50" width="760" height="1000" fill="#f6f0dc"/><g transform="translate(60 40)" font-family="Arial, sans-serif" font-size="26" fill="#1c1c1c"><text x="60" y="90" font-size="40" font-weight="700">Delivery slip</text><text x="60" y="128" fill="#555">Sample for the demo</text><path d="M60 155H740M60 520H740" stroke="#1c1c1c" stroke-width="2"/>${row(210, "LR number", load.lr)}${row(260, "From", load.origin)}${row(310, "To", load.destination)}${row(360, "Customer", load.customer)}${row(410, "Vehicle", load.vehicle)}${row(460, "Goods", `${load.packages} packages, ${load.goods}`)}<text x="60" y="590">Packages received</text><g fill="none" stroke="#1b3a94" stroke-width="5" stroke-linecap="round"><path d="M90 850c30-70 60-90 55-30s-20 60 10 10 40-30 35 5 25 10 45-15 25 30 60-5 50-10 75-20"/></g><text x="330" y="595" font-size="52" font-family="Bradley Hand, Comic Sans MS, cursive" fill="#1b3a94">${received}</text><path d="M60 890H380" stroke="#1c1c1c" stroke-width="2"/><text x="60" y="930" fill="#555">Receiver's signature</text><g transform="rotate(-12 600 800)" fill="none" stroke="#7a2a86" stroke-width="5"><circle cx="600" cy="800" r="105"/><circle cx="600" cy="800" r="82" stroke-width="2"/><g fill="#7a2a86" stroke="none" text-anchor="middle" font-weight="700" font-size="30"><text x="600" y="795">RECEIVED</text><text x="600" y="830" font-size="22">Sample stamp</text></g></g></g></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const SIGNATURE = "M30 70L42 38L52 30L56 48L50 78L62 60L76 44L82 62L92 66L104 48L112 64L128 58L142 46L150 62L172 54L196 50L228 42";

/** Made-up trips. "00" is not a real district code, so no number plate belongs to anyone. */
export function sampleTrips(today: string): Trip[] {
  const rows: [string, string, string, string, string, number, number, number, null | [day: number, received: number, note: string, receiver: string], boolean][] = [
    ["Kolkata", "Patna", "Sample Auto Spares", "WB 00 C 4417", "Auto parts", 48, 18500, -1, [-1, 48, "", "Ramesh (sample)"], false],
    ["Kolkata", "Ranchi", "Sample Home Stores", "WB 00 D 2086", "Kitchenware", 60, 22000, -1, [-1, 58, "Two cartons missing from the last row.", "Anita (sample)"], false],
    ["Howrah", "Bhubaneswar", "Sample Textiles", "WB 00 A 7350", "Cotton rolls", 32, 26500, 0, null, false],
    ["Kolkata", "Siliguri", "Sample Tea Traders", "WB 00 K 1192", "Packing material", 110, 14500, -1, null, false],
    ["Durgapur", "Guwahati", "Sample Hardware", "WB 00 F 5628", "Pipe fittings", 75, 41000, 2, null, false],
    ["Kolkata", "Asansol", "Sample Pharma", "WB 00 B 3904", "Medicine cartons", 24, 9800, -3, [-3, 24, "", "Farhan (sample)"], true],
  ];
  return rows.map(([origin, destination, customer, vehicle, goods, packages, freight, due, done, billed], i) => {
    const load = { lr: 4821 + i, origin, destination, customer, vehicle, goods, packages };
    return {
      ...load, id: i + 1, freight, due: addDays(today, due), token: "", sharedAt: "", settled: false, billed,
      proof: done && { at: `${addDays(today, done[0])}T10:42:00Z`, received: done[1], note: done[2], receiver: done[3], signature: SIGNATURE, photo: sampleSlip(load, done[1]) },
    };
  });
}

export function dueText(trip: Trip, today: string): string {
  return trip.due === today ? "Due today" : `Due ${formatDate(trip.due)}`;
}
