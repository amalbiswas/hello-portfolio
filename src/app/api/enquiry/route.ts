import { readEnquiry } from "@/demos/quote-engine/reader";
import { pasted, readRoute } from "@/shared/readRoute";

/** Reads a pasted enquiry for QuotePounce. */
export const POST = readRoute(readEnquiry, pasted);
