import { readNeeds } from "@/demos/property-bingo/reader";
import { readRoute } from "@/shared/readRoute";

/** Reads what a customer is looking for, for PropertyBingo. */
export const POST = readRoute(readNeeds);
