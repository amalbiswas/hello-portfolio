"use client";

import { ChefHat, IndianRupee, LayoutGrid, NotebookText } from "lucide-react";
import { Hanken_Grotesk, Lora } from "next/font/google";
import { useEffect, useEffectEvent, useRef } from "react";
import { useHash } from "@/shared/localStore";
import { AppShell } from "@/shared/ui/AppShell";
import { useToast } from "@/shared/ui/kit";
import { defaultConfig } from "./config";
import { HereTable, PhoneTable } from "./Customer";
import { receive, shareOpen, type Cafe } from "./logic";
import { Codes, Menu, Sales } from "./Owner";
import { closeCafe, published, sync } from "./shared";
import { Kitchen, Tables } from "./Staff";
import { store, type Toast } from "./store";
import "./theme.css";

const hanken = Hanken_Grotesk({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-hanken", preload: false });
const lora = Lora({ subsets: ["latin"], weight: ["600"], variable: "--font-lora", preload: false });

const TABS = [
  { hash: "", label: "Tables", icon: LayoutGrid },
  { hash: "#kitchen", label: "Kitchen", icon: ChefHat },
  { hash: "#menu", label: "Menu", icon: NotebookText },
  { hash: "#sales", label: "Sales", icon: IndianRupee },
];
const CHECK_EVERY = 3000;

/** Sends what changed to the customers' phones and brings their orders in, while the codes are open. */
function usePhoneOrders(cafe: Cafe | null, showToast: Toast) {
  const staff = cafe && shareOpen(cafe) ? cafe.share!.staff : null;
  const now = cafe && staff ? published(cafe) : "";
  const sent = useRef("");
  const running = useRef(false);

  const check = useEffectEvent(async () => {
    // One at a time, so an older answer can't overwrite a newer one.
    if (!staff || running.current) return;
    running.current = true;
    const sending = now;
    try {
      const got = await sync(staff, sending === sent.current ? null : sending);
      sent.current = sending;
      if (got) {
        const known = new Set(cafe!.tickets.map((t) => t.id));
        const arrived = got.orders.filter((o) => !known.has(o.id));
        store.update((c) => (c.share?.staff === staff ? receive(c, got.orders, got.asked) : c));
        if (arrived.length) showToast(`New order from table ${[...new Set(arrived.map((o) => o.table))].join(", ")}`);
      } else {
        store.update((c) => ({ ...c, share: null }));
        showToast("The table codes have closed");
      }
    } catch {
      // A missed check is harmless: the next one sends and brings the same things.
    }
    running.current = false;
  });

  useEffect(() => {
    if (!staff) return;
    sent.current = "";
    const look = () => void check();
    // Kept on while the page is hidden, because a cafe may have another window in front.
    const timer = setInterval(look, CHECK_EVERY);
    return () => clearInterval(timer);
  }, [staff]);
  // A change goes out at once. If a check is under way, the next one takes it.
  useEffect(() => { if (now) void check(); }, [now]);
}

export default function BistroBeep({ config = defaultConfig }: { config?: typeof defaultConfig }) {
  const cafe = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  // A customer's phone has its own sample cafe in storage, and must not act for it.
  const onPhone = view === "order";
  usePhoneOrders(onPhone ? null : cafe, showToast);

  if (!cafe) return <p className="p-8">Opening the cafe…</p>;
  const table = Number(id) >= 1 && Number(id) <= cafe.tables ? Math.floor(Number(id)) : undefined;
  const asCustomer = view === "customer";

  let screen;
  if (onPhone) screen = <PhoneTable key={id} seat={id ?? ""} showToast={showToast} />;
  else if (asCustomer) screen = <HereTable key={id} cafe={cafe} table={table ?? 1} name={config.companyName} />;
  else if (view === "kitchen") screen = <Kitchen cafe={cafe} showToast={showToast} />;
  else if (view === "menu") screen = <Menu cafe={cafe} showToast={showToast} />;
  else if (view === "sales") screen = <Sales cafe={cafe} config={config} />;
  else if (view === "codes") screen = <Codes cafe={cafe} config={config} showToast={showToast} />;
  else screen = <Tables cafe={cafe} open={view === "table" ? table : undefined} config={config} showToast={showToast} />;

  return (
    <AppShell
      name="BistroBeep"
      brand={config}
      trade="bistro-beep"
      fonts={`${hanken.variable} ${lora.variable}`}
      tabs={onPhone || asCustomer ? [] : TABS}
      at={view === "table" || view === "codes" ? "" : undefined}
      other={onPhone ? undefined : asCustomer ? { label: "Cafe", hash: table ? `#table/${table}` : "" } : { label: "Customer", hash: `#customer/${(view === "table" && table) || 1}` }}
      onSample={onPhone ? undefined : () => {
        // The old codes would lead nowhere. If there is no signal, they close by themselves within a day.
        if (cafe.share) closeCafe(cafe.share.staff).catch(() => {});
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {screen}
      {toast}
    </AppShell>
  );
}
