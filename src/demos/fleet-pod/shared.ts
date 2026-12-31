import { matches } from "@/shared/localStore";
import { callDatabase } from "@/shared/supabase";
import type { Load, Proof, Trip } from "./logic";

export type SharedTrip = Load & { delivered: { at: string; receiver: string } | null };

/** Sends the driver's part of a trip. The freight never leaves the office's device. */
export async function shareTrip(trip: Trip): Promise<string> {
  const token = await callDatabase("fleet_share", {
    p_lr: trip.lr, p_origin: trip.origin, p_destination: trip.destination, p_customer: trip.customer, p_vehicle: trip.vehicle, p_goods: trip.goods, p_packages: trip.packages,
  });
  if (typeof token !== "string") throw new Error("The database sent no token");
  return token;
}

const isDate = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));

/** Null when the link has closed. */
export async function readTrip(token: string): Promise<SharedTrip | null> {
  const rows = await callDatabase("fleet_trip", { p_token: token });
  const text = "string";
  const fits = matches(rows, [{ lr: "number", origin: text, destination: text, customer: text, vehicle: text, goods: text, packages: "number", delivered_at: (v) => v === null || isDate(v) }]);
  if (!fits) throw new Error("The database sent a trip this page can't read");
  const [row] = rows as (Load & { delivered_at: string | null; receiver: string | null })[];
  if (!row) return null;
  const { delivered_at, receiver, ...load } = row;
  return { ...load, delivered: delivered_at === null ? null : { at: delivered_at, receiver: receiver ?? "" } };
}

/** The first proof counts, so sending the same one twice is safe. A photo needs longer than other calls on a weak signal. */
export function sendProof(token: string, proof: Omit<Proof, "at">): Promise<unknown> {
  return callDatabase("fleet_deliver", { p_token: token, p_received: proof.received, p_note: proof.note, p_receiver: proof.receiver, p_signature: proof.signature, p_photo: proof.photo }, 60_000);
}

export async function readProofs(tokens: string[]): Promise<{ token: string; proof: Proof }[]> {
  const rows = await callDatabase("fleet_proofs", { p_tokens: tokens });
  if (!matches(rows, [{ token: "string", delivered_at: isDate, ...PROOF }])) throw new Error("The database sent a proof this page can't read");
  return (rows as (Proof & { token: string; delivered_at: string })[]).map(({ token, delivered_at, ...proof }) => ({ token, proof: { ...proof, at: delivered_at } }));
}

/** A photo is checked because it becomes the address of a picture. */
export const PROOF = {
  received: "number", note: "string", receiver: "string",
  signature: (v: unknown) => typeof v === "string" && /^[ML\d ]*$/.test(v),
  photo: (v: unknown) => typeof v === "string" && /^data:image\/(jpeg;base64|svg\+xml),/.test(v),
} as const;
