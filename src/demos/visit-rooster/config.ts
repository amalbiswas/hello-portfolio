import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Services",
  logoMark: "SS",
  primaryColor: "#7a1f4b",
  accentColor: "#f2b01e",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  // Not a real UPI handle, so a scanned demo code can't pay anyone.
  upiId: "demo-visits@example",
};

/** The working day, in whole hours. */
export const OPEN = 7;
export const CLOSE = 21;
/** Wake up this many days before a service is due, and before a yearly plan ends. */
export const SERVICE_NOTICE = 7;
export const PLAN_NOTICE = 15;
export const MAX_PRICE = 500000;

/** `every` is the months until it is needed again, or 0 when it isn't regular work. It must divide 12. */
export type Service = { name: string; price: number; hours: number; every: number; carry: string[] };
/** `advance` is the percentage asked for when a visit is booked. */
export type Trade = { id: string; name: string; group: string; advance: number; services: Service[] };

/** Brides and birthdays are booked for a date, so these trades say "booking" and see what is coming up. */
export const forEvents = (trade: Trade) => trade.group === "Beauty and events";

const work = (name: string, price: number, hours: number, every: number, carry: string): Service => ({ name, price, hours, every, carry: carry.split(", ") });

export const TRADES: Trade[] = [
  { id: "ac", name: "AC technician", group: "Repairs and installation", advance: 0, services: [
    work("AC service", 600, 1, 4, "Jet pump, Cleaning cover, Fin brush"),
    work("Gas refill", 2500, 2, 0, "Gas cylinder, Gauge set, Vacuum pump"),
    work("AC installation", 1500, 2, 0, "Wall bracket, Drill, Copper pipe"),
  ] },
  { id: "electrician", name: "Electrician", group: "Repairs and installation", advance: 0, services: [
    work("Safety check", 500, 1, 12, "Tester, Multimeter, Spare fuses"),
    work("Fan or light fitting", 300, 1, 0, "Ladder, Screwdrivers, Insulation tape"),
    work("Wiring repair", 1200, 2, 0, "Wire roll, Tester, Switches"),
  ] },
  { id: "plumber", name: "Plumber", group: "Repairs and installation", advance: 0, services: [
    work("Water tank cleaning", 900, 2, 6, "Pump, Brushes, Disinfectant"),
    work("Leak repair", 400, 1, 0, "Pipe wrench, Thread tape, Washers"),
    work("Bathroom fitting", 1800, 3, 0, "Drill, Pipe cutter, Sealant"),
  ] },
  { id: "ro", name: "RO technician", group: "Repairs and installation", advance: 0, services: [
    work("Filter change", 1200, 1, 6, "Filter set, TDS meter, Spanner"),
    work("Membrane change", 2200, 1, 12, "Membrane, TDS meter, Spanner"),
    work("RO installation", 500, 1, 0, "Drill, Inlet valve, Pipe"),
  ] },
  { id: "appliance", name: "Appliance repair", group: "Repairs and installation", advance: 0, services: [
    work("Washing machine service", 700, 1, 6, "Descaler, Tool kit, Drain hose"),
    work("Fridge repair", 1500, 2, 0, "Thermostat, Gauge set, Multimeter"),
    work("Microwave repair", 900, 1, 0, "Fuses, Multimeter, Tool kit"),
  ] },
  { id: "carpenter", name: "Carpenter", group: "Repairs and installation", advance: 25, services: [
    work("Furniture repair", 800, 2, 0, "Wood glue, Clamps, Screws"),
    work("Door or lock fitting", 600, 1, 0, "Drill, Chisel set, Hinges"),
    work("Shelf fitting", 1200, 2, 0, "Spirit level, Drill, Brackets"),
  ] },
  { id: "cctv", name: "CCTV technician", group: "Repairs and installation", advance: 25, services: [
    work("Camera check-up", 800, 1, 6, "Ladder, Lens cloth, Cable tester"),
    work("Camera installation", 3500, 3, 0, "Cameras, Cable, Drill"),
    work("Recorder repair", 1500, 1, 0, "Hard disk, Power adapter, Monitor"),
  ] },
  { id: "lift", name: "Lift technician", group: "Repairs and installation", advance: 0, services: [
    work("Monthly lift service", 2500, 2, 1, "Grease, Tool kit, Warning sign"),
    work("Yearly safety check", 6000, 3, 12, "Load weights, Checklist, Tool kit"),
    work("Breakdown visit", 1800, 2, 0, "Tool kit, Relay set, Warning sign"),
  ] },
  { id: "pest", name: "Pest control", group: "Home care", advance: 0, services: [
    work("Cockroach treatment", 1200, 1, 3, "Gel, Sprayer, Gloves and mask"),
    work("General pest control", 1800, 2, 6, "Sprayer, Chemical, Gloves and mask"),
    work("Termite treatment", 6500, 3, 12, "Drill, Chemical, Sealing putty"),
  ] },
  { id: "cleaning", name: "Home cleaning", group: "Home care", advance: 0, services: [
    work("Kitchen deep clean", 1800, 3, 3, "Degreaser, Steam cleaner, Cloths"),
    work("Bathroom deep clean", 700, 1, 1, "Descaler, Brushes, Gloves"),
    work("Sofa cleaning", 1200, 2, 6, "Vacuum cleaner, Shampoo, Brushes"),
  ] },
  { id: "painter", name: "Painter", group: "Home care", advance: 30, services: [
    work("One-room painting", 7000, 8, 0, "Rollers, Dust sheets, Masking tape"),
    work("Damp wall repair", 3500, 4, 0, "Scraper, Waterproof coat, Putty"),
    work("Colour visit", 300, 1, 0, "Shade card, Measuring tape, Sample pots"),
  ] },
  { id: "gardener", name: "Gardener", group: "Home care", advance: 0, services: [
    work("Monthly garden care", 1000, 2, 1, "Pruner, Compost, Sprayer"),
    work("Repotting", 600, 1, 12, "Pots, Potting mix, Trowel"),
    work("Balcony garden setup", 4500, 4, 0, "Planters, Potting mix, Plants"),
  ] },
  { id: "makeup", name: "Makeup artist", group: "Beauty and events", advance: 30, services: [
    work("Bridal makeup", 15000, 4, 0, "Bridal kit, Lashes, Ring light"),
    work("Party makeup", 3500, 2, 0, "Party kit, Lashes, Setting spray"),
    work("Facial and clean-up", 1500, 1, 1, "Facial kit, Towels, Headbands"),
  ] },
  { id: "hair", name: "Hairdresser", group: "Beauty and events", advance: 20, services: [
    work("Hair colour", 2200, 2, 2, "Colour tubes, Foils, Cape"),
    work("Haircut at home", 500, 1, 1, "Scissors, Cape, Trimmer"),
    work("Hair styling for an event", 2500, 2, 0, "Curler, Pins, Hair spray"),
  ] },
  { id: "henna", name: "Henna artist", group: "Beauty and events", advance: 30, services: [
    work("Bridal henna", 6000, 5, 0, "Fresh cones, Design book, Cushion"),
    work("Guest henna", 2500, 3, 0, "Fresh cones, Design book, Tissues"),
    work("Baby shower henna", 1800, 2, 0, "Fresh cones, Design book, Cushion"),
  ] },
  { id: "photo", name: "Photographer", group: "Beauty and events", advance: 40, services: [
    work("Birthday shoot", 6000, 4, 0, "Two batteries, Flash, Memory cards"),
    work("Family portrait", 3000, 2, 12, "Portrait lens, Backdrop, Reflector"),
    work("Product shoot", 4500, 3, 0, "Light tent, Macro lens, Tripod"),
  ] },
];
