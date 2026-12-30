export type Demo = {
  slug: string;
  title: string;
  sector: string;
  audience: string;
  pain: string;
  chips: string[];
};

export const demos: Demo[] = [
  {
    slug: "quote-engine",
    title: "Quote Engine",
    sector: "Manufacturing",
    audience: "Workshops",
    pain: "Turn a raw enquiry into a branded GST quotation in about two minutes.",
    chips: ["GST quotation as a PDF", "Sharing on WhatsApp", "Saved items with HSN codes"],
  },
  {
    slug: "order-desk",
    title: "Order Desk",
    sector: "Manufacturing",
    audience: "Factories and wholesalers",
    pain: "Know where every order stands, and stop trucks leaving without their papers.",
    chips: ["Progress of every order", "Paper check before dispatch", "Status page for the buyer"],
  },
  {
    slug: "ca-doc-bot",
    title: "CA Document Desk",
    sector: "CA & Finance",
    audience: "CA firms",
    pain: "See which clients still owe GST papers, and chase each one with a tap.",
    chips: ["Filing status of every client", "Reminders on WhatsApp", "Upload page for clients"],
  },
  {
    slug: "clinic-desk",
    title: "Clinic Desk",
    sector: "Clinics & Salons",
    audience: "Clinics and salons",
    pain: "Run the day's queue, cut no-shows and collect advances by UPI.",
    chips: ["The day's queue", "Advance payment by UPI", "Booking by patients"],
  },
  {
    slug: "gym-desk",
    title: "Gym Desk",
    sector: "Gyms",
    audience: "Local gyms",
    pain: "Collect fees on time, and let members book their own slots and trainers.",
    chips: ["Fee tracking and reminders", "Trainer profiles and booking", "Slots you open and close"],
  },
  {
    slug: "garage-desk",
    title: "Garage Desk",
    sector: "Garages",
    audience: "Car garages",
    pain: "Get repairs approved item by item on the customer's own phone, before work starts.",
    chips: ["Damage photos at check-in", "Repair approval by link", "Six-month service reminders"],
  },
];

export const planned = [
  { title: "Realty CRM", audience: "Real estate brokers", pain: "Qualify leads and schedule site visits." },
  { title: "Coaching Fees", audience: "Coaching centres", pain: "Track batches and remind parents about fees." },
  { title: "COD Guard", audience: "Online sellers", pain: "Confirm cash-on-delivery orders before shipping." },
  { title: "Fleet POD", audience: "Transporters", pain: "Capture proof of delivery from the driver's phone." },
  { title: "Solar BOQ", audience: "Solar installers", pain: "Estimate a rooftop system and track payments." },
];

/** Set NEXT_PUBLIC_STANDALONE_DEMO to a demo's slug to show only that demo. */
export const standaloneDemo = demos.find((d) => d.slug === process.env.NEXT_PUBLIC_STANDALONE_DEMO);
