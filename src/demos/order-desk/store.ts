import { createLocalStore } from "@/shared/localStore";
import { parseSaved, todayInIndia, type Orders } from "./logic";
import { sampleOrders } from "./sampleData";

export const store = createLocalStore<Orders>("order-desk-demo", parseSaved, () => sampleOrders(todayInIndia()));
