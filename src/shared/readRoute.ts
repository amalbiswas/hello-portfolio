import { createHmac } from "node:crypto";
import { callDatabase } from "./supabase";
import { MAX_MESSAGE } from "./whatsapp";

const fail = (status: number, error: string) => Response.json({ error }, { status });

type Accept<T> = {
  /** What the page sent, or null when it can't be used. */
  from: (body: unknown) => T | null;
  refuse: string;
};

export const pasted: Accept<string> = {
  from: (body) => {
    const message = (body as { message?: unknown } | null)?.message;
    return typeof message === "string" && message.trim().length <= MAX_MESSAGE ? message.trim() || null : null;
  },
  refuse: `Paste a message of up to ${MAX_MESSAGE} characters.`,
};

/** Answers a page that sends something for the AI to read. The daily limit counts all apps together. Nothing that is sent is stored or logged here. */
export const readRoute = <T>(read: (sent: T) => Promise<unknown>, { from, refuse }: Accept<T>) => async (request: Request) => {
  const sent = from(await request.json().catch(() => null));
  if (sent === null) return fail(400, refuse);

  try {
    const secret = process.env.CLOUDFLARE_API_TOKEN;
    if (!secret) throw new Error("CLOUDFLARE_API_TOKEN is not set");
    // Vercel sets this header itself, so a visitor can't fake it there.
    const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    const visitor = createHmac("sha256", secret).update(address).digest("hex");
    if (!(await callDatabase("enquiry_take_turn", { p_visitor: visitor }))) {
      return fail(429, "You've reached today's limit for reading messages. You can still fill in the form below.");
    }
    return Response.json(await read(sent));
  } catch (error) {
    console.error("Message not read:", error instanceof Error ? error.message : "unknown error");
    return fail(503, "The message couldn't be read just now. Try again in a minute, or fill in the form below.");
  }
};
