"use client";

import { ClipboardList, FileWarning, Plus } from "lucide-react";
import { Archivo } from "next/font/google";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { useHash } from "@/shared/localStore";
import { AppShell, type Tab } from "@/shared/ui/AppShell";
import { useToast } from "@/shared/ui/kit";
import { defaultConfig, type Mode } from "./config";
import { BuyerPage, OrderPage } from "./OrderPage";
import type { Order } from "./logic";
import { NewOrder, OrderList, Papers } from "./Orders";
import { store } from "./store";
import "./theme.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", preload: false });

const TABS: Tab[] = [
  { hash: "", label: "Orders", icon: ClipboardList },
  { hash: "#papers", label: "Papers", icon: FileWarning },
  { hash: "#new", label: "Add order", icon: Plus },
];

export default function OrderDesk({ config = defaultConfig }: { config?: Brand }) {
  const orders = store.use();
  const hash = useHash();
  const [view, id] = hash.slice(1).split("/");
  const [mode, setMode] = useState<Mode>("manufacturer");
  const [toast, showToast] = useToast();

  if (!orders) return <p className="p-8">Opening your orders…</p>;

  const order = [...orders.manufacturer, ...orders.wholesaler].find((o) => o.id === id);
  const buying = view === "buyer";
  const put = (changed: Order) =>
    store.update((all) => ({ ...all, [changed.mode]: all[changed.mode].map((o) => (o.id === changed.id ? changed : o)) }));
  /** Saves one order. Undo puts it back as it was. */
  const save = (changed: Order, message: string) => {
    const before = orders[changed.mode].find((o) => o.id === changed.id);
    put(changed);
    showToast(message, before && (() => put(before)));
  };
  const otherMode: Mode = mode === "manufacturer" ? "wholesaler" : "manufacturer";

  return (
    <AppShell
      brand={config} trade="order-desk" fonts={archivo.variable}
      tabs={buying ? [] : TABS} at={view === "order" ? "" : hash}
      other={buying ? { label: "Office", hash: order ? `#order/${order.id}` : "" } : { label: "Buyer", hash: `#buyer/${(order ?? orders[mode][0])?.id ?? ""}` }}
      extra={buying ? undefined : {
        label: `Show the ${otherMode}'s orders`,
        act: () => { setMode(otherMode); window.location.hash = ""; showToast(`Showing the ${otherMode}'s orders`); },
      }}
      onSample={() => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {buying ? <BuyerPage order={order} />
        : view === "order" ? (order ? <OrderPage key={id} order={order} save={save} showToast={showToast} /> : <NotFound />)
        : view === "papers" ? <Papers orders={orders[mode]} save={save} />
        : view === "new" ? (
          <NewOrder
            mode={mode} orders={orders[mode]}
            add={(added) => {
              store.update((all) => ({ ...all, [mode]: [...all[mode], added] }));
              window.location.hash = "";
              showToast(`${added.id} added`);
            }}
          />
        ) : <OrderList key={mode} mode={mode} orders={orders[mode]} save={save} />}
      {toast}
    </AppShell>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-extrabold">This order isn&apos;t in the demo</h1>
      <p className="my-4">It may have been cleared when the sample data was loaded again.</p>
      <a href="#" className="btn btn-primary">Back to all orders</a>
    </>
  );
}
