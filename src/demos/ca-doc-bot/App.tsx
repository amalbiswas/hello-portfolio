"use client";

import { FileCheck2, ScanLine, UsersRound } from "lucide-react";
import { Mukta } from "next/font/google";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { todayInIndia } from "@/shared/format";
import { useHash } from "@/shared/localStore";
import { AppShell, type Tab } from "@/shared/ui/AppShell";
import { EmptyState, useToast } from "@/shared/ui/kit";
import { defaultConfig } from "./config";
import { Desk } from "./Desk";
import { workingPeriod } from "./logic";
import { Portal } from "./Portal";
import { BillList, Register } from "./Register";
import { store } from "./store";
import "./theme.css";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-mukta", preload: false });

const TABS: Tab[] = [
  { hash: "", label: "Clients", icon: UsersRound },
  { hash: "#bills", label: "Check bills", icon: ScanLine },
  { hash: "#filed", label: "Filed", icon: FileCheck2 },
];

export default function CaDocBot({ config = defaultConfig }: { config?: Brand }) {
  const clients = store.use();
  const hash = useHash();
  const [period, setPeriod] = useState(() => workingPeriod(todayInIndia()));
  const [toast, showToast] = useToast();

  if (!clients) return <p className="p-8">Opening your clients…</p>;

  const [view, id] = hash.slice(1).split("/");
  const uploading = view === "upload";
  const chosen = clients.find((c) => c.id === id);
  const client = chosen ?? clients.find((c) => !c.filed) ?? clients[0];
  const checking = view === "check" && chosen;

  return (
    <AppShell
      name="FilingNudge" brand={config} trade="ca-doc-bot" fonts={mukta.variable}
      tabs={uploading || checking ? [] : TABS}
      other={uploading ? { label: "Firm", hash: "" } : { label: "Client", hash: chosen ? `#upload/${chosen.id}` : "#upload" }}
      onSample={() => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {!client ? <EmptyState text="No clients yet." action="Load Sample Data" onAction={store.reset} />
        : uploading ? <Portal key={client.id} client={client} clients={clients} firm={config} showToast={showToast} />
        : checking ? <Desk key={chosen.id} client={chosen} clients={clients} firm={config.companyName} showToast={showToast} />
        : view === "bills" ? <BillList clients={clients} />
        : <Register key={view} clients={clients} firm={config.companyName} filed={view === "filed"} period={period} setPeriod={setPeriod} showToast={showToast} />}
      {toast}
    </AppShell>
  );
}
