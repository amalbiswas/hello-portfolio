import { startingPapers, type Mode } from "./config.ts";
import { addDays, type Order, type Orders } from "./logic.ts";

/** Made-up businesses. Due dates move with today so the demo never looks stale. */
export function sampleOrders(today: string): Orders {
  const make = (
    mode: Mode, number: number, buyer: string, item: string, quantity: string,
    dueIn: number, stage: string, ready: string[],
  ): Order => ({
    id: `ORD-${number}`, mode, buyer, item, quantity, stage,
    poNumber: `PO/${number - 700}`,
    due: addDays(today, dueIn),
    papers: startingPapers(mode).map((p) => (ready.includes(p.name) ? { ...p, state: "Ready" } : p)),
  });
  const factoryPapers = ["Buyer PO", "Test certificate", "Inspection report", "Tax invoice", "Delivery challan"];
  const tradePapers = ["Buyer PO", "Tax invoice", "Delivery challan"];

  return {
    manufacturer: [
      make("manufacturer", 1042, "Sample Engineering Works", "SS 304 flanges", "200 pcs", -2, "Quality check", ["Buyer PO", "Test certificate"]),
      make("manufacturer", 1043, "Demo Pumps & Valves", "Mild steel brackets", "500 pcs", 1, "Packed", ["Buyer PO", "Inspection report", "Tax invoice"]),
      make("manufacturer", 1044, "Example Fabricators", "Laser-cut base plates", "80 pcs", 5, "In production", ["Buyer PO"]),
      make("manufacturer", 1045, "Sample Agro Machines", "Machined shafts", "60 pcs", 12, "Confirmed", []),
      make("manufacturer", 1041, "Demo Conveyors", "Roller housings", "120 pcs", -1, "Dispatched", factoryPapers),
    ],
    wholesaler: [
      make("wholesaler", 2018, "Sample Hardware Store", "Hinges and door handles", "40 boxes", -1, "Picking", ["Buyer PO"]),
      make("wholesaler", 2019, "Demo Electricals", "Copper wire, 1.5 sq mm", "75 coils", 0, "Packed", ["Buyer PO", "Tax invoice"]),
      make("wholesaler", 2020, "Example Kirana Mart", "Steel storage racks", "12 sets", 4, "Confirmed", []),
      make("wholesaler", 2017, "Sample Paint House", "Brushes and rollers", "30 cartons", -3, "Delivered", tradePapers),
    ],
  };
}
