import { createHmac } from "node:crypto";
import { MAX_MESSAGE } from "@/demos/quote-engine/config";
import { readEnquiry } from "@/demos/quote-engine/reader";
import { callDatabase } from "@/shared/supabase";

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Reads a pasted enquiry for QuotePounce with Cloudflare's AI. Nothing in the message is stored or logged here. */
export async function POST(request: Request) {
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
    return Response.json(await readEnquiry(message));
  } catch (error) {
    console.error("Enquiry not read:", error instanceof Error ? error.message : "unknown error");
    return fail(503, "The message couldn't be read just now. Try again in a minute, or fill in the form below.");
  }
}
