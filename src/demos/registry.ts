import type { ComponentType } from "react";
import OrderDesk from "./order-desk/App";

export type Demo = {
  slug: string;
  title: string;
  audience: string;
  tagline: string;
  App: ComponentType;
};

export const demos: Demo[] = [
  {
    slug: "order-desk",
    title: "Order Desk",
    audience: "For manufacturers and wholesalers",
    tagline: "Know where every order stands. Send every dispatch with its papers complete.",
    App: OrderDesk,
  },
];

/** Set NEXT_PUBLIC_STANDALONE_DEMO to a demo's slug to show only that demo. */
export const standaloneDemo = demos.find((d) => d.slug === process.env.NEXT_PUBLIC_STANDALONE_DEMO);
