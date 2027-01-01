"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const apps: Record<string, ComponentType> = {
  "quote-engine": dynamic(() => import("./quote-engine/App")),
  "order-desk": dynamic(() => import("./order-desk/App")),
  "ca-doc-bot": dynamic(() => import("./ca-doc-bot/App")),
  "clinic-desk": dynamic(() => import("./clinic-desk/App")),
  "gym-desk": dynamic(() => import("./gym-desk/App")),
  "garage-desk": dynamic(() => import("./garage-desk/App")),
  "fleet-pod": dynamic(() => import("./fleet-pod/App")),
  "bistro-beep": dynamic(() => import("./bistro-beep/App")),
  "lobby-hello": dynamic(() => import("./lobby-hello/App")),
  "visit-rooster": dynamic(() => import("./visit-rooster/App")),
  "my-tuition-batches": dynamic(() => import("./my-tuition-batches/App")),
  "property-bingo": dynamic(() => import("./property-bingo/App")),
  "dues-diplomat": dynamic(() => import("./dues-diplomat/App")),
};

export function DemoApp({ slug }: { slug: string }) {
  const App = apps[slug];
  return <App />;
}
