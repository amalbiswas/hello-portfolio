import { matches } from "@/shared/localStore";
import { callDatabase } from "@/shared/supabase";
import { DAMAGES } from "./config";
import type { Damage, Job } from "./logic";

/** The part of a job a customer may see. Names, phone numbers and photos never leave the garage's device. */
export type Estimate = { token: string; car: string; plate: string; damage: Damage[]; items: { name: string; price: number }[]; approved: boolean[] | null };

export async function shareEstimate(job: Job): Promise<string> {
  const token = await callDatabase("garage_share", {
    p_car: job.car, p_plate: job.plate, p_damage: job.corners.map((c) => c.damage), p_items: job.items.map(({ name, price }) => ({ name, price })),
  });
  if (typeof token !== "string") throw new Error("The database sent no token");
  return token;
}

export async function readEstimates(tokens: string[]): Promise<Estimate[]> {
  const rows = await callDatabase("garage_read", { p_tokens: tokens });
  const fits = matches(rows, [{
    token: "string", car: "string", plate: "string", damage: [(v) => DAMAGES.includes(v as Damage)],
    items: [{ name: "string", price: "number" }], approved: (v) => v === null || matches(v, ["boolean"]),
  }]);
  if (!fits) throw new Error("The database sent an estimate this page can't read");
  return rows as Estimate[];
}

export function sendAnswer(token: string, approved: boolean[]): Promise<unknown> {
  return callDatabase("garage_answer", { p_token: token, p_approved: approved });
}
