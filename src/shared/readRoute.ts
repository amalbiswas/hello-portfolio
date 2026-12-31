import { createHmac } from "node:crypto";
import { callDatabase } from "./supabase";
import { MAX_MESSAGE } from "./whatsapp";

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Answers a page that sends a pasted message. The daily limit counts all apps together. Nothing in the message is stored or logged here. */
export const readRoute = (read: (message: string) => Promise<unknown>) => async (request: Request) => {
  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE) return fail(400, `Paste a message of up to ${MAX_MESSAGE} characters.`);

  try {
    const secret = process.env.CLOUDFLARE_API_TOKEN;
    if (!secret) throw new Error("CLOUDFLARE_API_TOKEN is not set");
    // Vercel sets this header itself, so a visitor can't fake it there.
    const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    const visitor = createHmac("sha256", secret).update(address).digest("hex");
    if (!(await callDatabase("enquiry_take_turn", { p_visitor: visitor }))) {
      return fail(429, "You've reached today's limit for reading messages. You can still fill in the form below.");
    }
    return Response.json(await read(message));
  } catch (error) {
    console.error("Message not read:", error instanceof Error ? error.message : "unknown error");
    return fail(503, "The message couldn't be read just now. Try again in a minute, or fill in the form below.");
  }
};
