import { readNeeds } from "@/demos/property-bingo/reader";
import { pasted, readRoute } from "@/shared/readRoute";

/** Reads what a customer is looking for, for PropertyBingo. */
export const POST = readRoute(readNeeds, pasted);
