import { BILL_PHOTOS, readBill } from "@/demos/ca-doc-bot/reader";
import { readRoute } from "@/shared/readRoute";

/** Reads a photo of a purchase bill for FilingNudge. */
export const POST = readRoute(readBill, BILL_PHOTOS);
