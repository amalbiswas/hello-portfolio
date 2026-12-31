import { matches } from "@/shared/localStore";
import { shrink } from "@/shared/photo";
import { callDatabase } from "@/shared/supabase";
import { MAX_PHOTO } from "./config";
import { forCustomer, type Answer, type Match, type SharedPlace } from "./logic";
import { drawing } from "./parts";
import { isAnswers, isPhoto } from "./store";

export type Shared = { customer: string; places: SharedPlace[]; answers: Record<string, Answer> };

/** Sends the chosen places without anything about their owners. */
export async function shareShortlist(customer: string, chosen: Match[]): Promise<string> {
  const places = await Promise.all(chosen.map(async (match) => ({ ...forCustomer(match), photo: match.place.photo || (await shrink(drawing(match.place), MAX_PHOTO)) })));
  const token = await callDatabase("property_share", { p_customer: customer, p_places: places }, 30_000);
  if (typeof token !== "string") throw new Error("The database sent no token");
  return token;
}

/** Null when the link has closed. */
export async function readShortlist(token: string): Promise<Shared | null> {
  const rows = await callDatabase("property_shortlist", { p_token: token }, 30_000);
  const text = "string";
  if (!matches(rows, [{ customer: text, answers: isAnswers, places: [{ id: "number", title: text, area: text, price: text, details: text, misses: text, photo: isPhoto }] }])) throw new Error("The database sent a shortlist this page can't read");
  return (rows as Shared[])[0] ?? null;
}

/** False when the link has closed. */
export const sendAnswer = async (token: string, placeId: number, answer: Answer) => (await callDatabase("property_answer", { p_token: token, p_place: placeId, p_answer: answer })) === true;

export async function readAnswers(tokens: string[]): Promise<{ token: string; answers: Record<string, Answer> }[]> {
  const rows = await callDatabase("property_answers", { p_tokens: tokens });
  if (!matches(rows, [{ token: "string", answers: isAnswers }])) throw new Error("The database sent answers this page can't read");
  return rows as { token: string; answers: Record<string, Answer> }[];
}
