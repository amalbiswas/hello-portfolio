export type Demo = {
  slug: string;
  title: string;
  sector: string;
  badge: string;
  pain: string;
  chips: string[];
};

export const demos: Demo[] = [
  {
    slug: "quote-engine",
    title: "Quote Engine",
    sector: "Manufacturing",
    badge: "Manufacturing & CNC",
    pain: "Turn a raw enquiry into a branded GST quotation in about two minutes.",
    chips: ["GST PDF", "WhatsApp Share", "HSN Presets"],
  },
  {
    slug: "order-desk",
    title: "Order Desk",
    sector: "Manufacturing",
    badge: "Factories & Wholesalers",
    pain: "Know where every order stands, and stop trucks leaving without their papers.",
    chips: ["Order Tracking", "Dispatch Check", "Buyer Link"],
  },
  {
    slug: "ca-doc-bot",
    title: "CA Document Desk",
    sector: "CA & Finance",
    badge: "CA Firms & Tax",
    pain: "See which clients still owe GST papers, and chase each one with a tap.",
    chips: ["Status Board", "WhatsApp Chase", "Client Upload"],
  },
  {
    slug: "clinic-desk",
    title: "Clinic Desk",
    sector: "Clinics & Salons",
    badge: "Clinics & Salons",
    pain: "Run the day's queue, cut no-shows and collect advances by UPI.",
    chips: ["Live Queue", "UPI Advance", "Self-Booking"],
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
