import { readReply } from "@/demos/dues-diplomat/reader";
import { pasted, readRoute } from "@/shared/readRoute";

/** Reads what a buyer says about an unpaid bill, for DuesDiplomat. */
export const POST = readRoute(readReply, pasted);
