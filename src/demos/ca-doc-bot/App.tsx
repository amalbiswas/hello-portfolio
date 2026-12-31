"use client";

import { FileCheck2, MessageCircle, ReceiptText, Search, Undo2 } from "lucide-react";
import { Mukta } from "next/font/google";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, todayInIndia } from "@/shared/format";
import { useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Kpi, Segmented, useToast } from "@/shared/ui/kit";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig } from "./config";
import { Desk } from "./Desk";
import { chaseMessage, dueDate, missingDocs, nextGstDue, periodLabel, statusOf, workingPeriod, type Client } from "./logic";
import { StatusPill } from "./parts";
import { Portal } from "./Portal";
import { changeClient, store } from "./store";
import "./theme.css";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-mukta" });

export default function CaDocBot({ config = defaultConfig }: { config?: Brand }) {
  const clients = store.use();
  const hash = useHash();
  const [toast, showToast] = useToast();

  if (!clients) return <p className="p-8">Opening your clients…</p>;

  const [view, id] = hash.slice(1).split("/");
  const uploading = view === "upload";
  const chosen = clients.find((c) => c.id === id);
  const client = chosen ?? clients.find((c) => !c.filed) ?? clients[0];

  return (
    <DemoShell
      brand={config}
      trade="ca-doc-bot"
      fonts={mukta.variable}
      tagline="Chartered Accountants"
      onSample={() => {
        store.reset();
        showToast("Sample data loaded");
      }}
      controls={
        <Segmented
          label="Whose screen to show" onDark value={uploading ? "upload" : "firm"}
          onChange={(v) => { window.location.hash = v === "upload" ? "upload" : ""; }}
          options={[{ value: "firm", label: "CA Firm" }, { value: "upload", label: "Client Upload" }]}
        />
      }
    >
      {!client ? <EmptyState text="No clients yet." action="Load Sample Data" onAction={store.reset} />
        : uploading ? <Portal key={client.id} client={client} clients={clients} firm={config} showToast={showToast} />
        : view === "check" && chosen ? <Desk key={chosen.id} client={chosen} clients={clients} firm={config.companyName} showToast={showToast} />
        : <Dashboard clients={clients} firm={config.companyName} showToast={showToast} />}
      {toast}
    </DemoShell>
  );
}

type Filter = "all" | "pending" | "received" | "filed";

function Dashboard({ clients, firm, showToast }: {
  clients: Client[];
  firm: string;
  showToast: (text: string) => void;
}) {
  const today = todayInIndia();
  const periods = [...new Set(clients.map((c) => c.period))].sort().reverse();
  const [period, setPeriod] = useState(workingPeriod(today));
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const current = periods.includes(period) ? period : periods[0];
  const due = nextGstDue(today);

  const inPeriod = clients.filter((c) => c.period === current);
  const lists: Record<Filter, Client[]> = {
    all: inPeriod,
    pending: inPeriod.filter((c) => ["Pending", "Overdue"].includes(statusOf(c, today))),
    received: inPeriod.filter((c) => statusOf(c, today) === "Received"),
    filed: inPeriod.filter((c) => c.filed),
  };
  const tabs: { key: Filter; label: string; tone: string }[] = [
    { key: "all", label: "Total clients", tone: "text-ink" },
    { key: "pending", label: "Pending docs", tone: "text-amber-700" },
    { key: "received", label: "Docs received", tone: "text-sky-700" },
    { key: "filed", label: "Filed", tone: "text-emerald-700" },
  ];
  const wanted = query.trim().toLowerCase();
  const shown = lists[filter].filter((c) => `${c.name} ${c.gstin}`.toLowerCase().includes(wanted));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h1 className="text-3xl leading-tight">Client register</h1>
        <p><strong className="font-bold">{due.days === 0 ? `${due.filing} is due today` : `${due.days} ${due.days === 1 ? "day" : "days"} to ${due.filing}`}</strong><span className="text-quiet">, due {formatDate(due.date)}</span></p>
      </div>
      <div role="group" aria-label="Show clients" className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tabs.map(({ key, label, tone }) => <Kpi key={key} label={label} tone={tone} value={lists[key].length} active={filter === key} onClick={() => setFilter(key)} />)}
      </div>
      <div className="card mt-4 p-4 sm:p-6">
      <p className="text-sm text-quiet">Next GST due date. Extensions aren&apos;t tracked in this demo.</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-[14rem_1fr]">
        <label className="label">
          Filing period
          <select className="field" value={current} onChange={(e) => setPeriod(e.target.value)}>
            {periods.map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
          </select>
        </label>
        <label className="label">
          Search by client name or GSTIN
          <span className="relative block">
            <Search aria-hidden className="absolute top-3.5 left-3 size-4 text-quiet" />
            <input type="search" className="field pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </span>
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState text="No clients match." action="Show all clients" onAction={() => { setFilter("all"); setQuery(""); }} />
        </div>
      ) : (
        <ul className="mt-5 border-t border-line">
          {shown.map((client) => {
            const status = statusOf(client, today);
            const missing = missingDocs(client);
            const bills = client.uploads.flatMap((u) => u.bill ?? []);
            const toCheck = bills.filter((b) => b.state !== "approved").length;
            const link = `${window.location.origin}${window.location.pathname}#upload/${client.id}`;
            return (
              <li
                key={client.id}
                className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 border-t border-line py-4 first:border-0 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)_7rem_20rem] lg:items-center"
              >
                <div className="min-w-0">
                  <h2 className="text-lg leading-tight font-bold break-words">{client.name}</h2>
                  <p className="text-sm text-quiet">{client.gstin}</p>
                </div>
                <p className="text-sm max-lg:col-start-1"><strong className="block font-semibold">{client.filing}</strong><span className="text-quiet">Due {formatDate(dueDate(client.filing, client.period))}</span></p>
                <div className="text-sm max-lg:col-span-2">
                  {missing.length === 0 ? <span className="block text-quiet">All papers in</span>
                    : <><strong className="font-semibold">{missing.length} missing</strong><span className="block text-quiet">{missing.join(", ")}</span></>}
                  {bills.length > 0 && (
                    <a href={`#check/${client.id}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline underline-offset-4 hover:decoration-2">
                      <ReceiptText aria-hidden className="size-4" />{toCheck ? `${toCheck} ${toCheck === 1 ? "bill" : "bills"} to check` : `${bills.length} bills approved`}
                      <span className="sr-only">, {client.name}</span>
                    </a>
                  )}
                </div>
                <p className="max-lg:col-start-2 max-lg:row-start-1"><StatusPill status={status} /></p>
                <div className="flex gap-2 max-lg:col-span-2 lg:justify-end">
                  {!client.filed && missing.length > 0 && (
                    <a
                      className="btn btn-whatsapp px-3 max-lg:flex-1" target="_blank" rel="noreferrer"
                      aria-label={`WhatsApp chase ${client.name}`}
                      href={whatsappLink(chaseMessage(client, firm, link))}
                      onClick={() => showToast("WhatsApp message ready")}
                    >
                      <MessageCircle aria-hidden className="size-4" />WhatsApp Chase
                    </a>
                  )}
                  <button
                    type="button" className="btn btn-outline px-3 max-lg:flex-1" aria-label={`${client.filed ? "Undo filed" : "Mark filed"}: ${client.name}`}
                    onClick={() => {
                      changeClient(client.id, (c) => ({ ...c, filed: !c.filed }));
                      showToast(client.filed ? `${client.name} reopened` : `${client.name} marked as filed`);
                    }}
                  >
                    {client.filed ? <><Undo2 aria-hidden className="size-4" />Undo filed</> : <><FileCheck2 aria-hidden className="size-4" />Mark Filed</>}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </>
  );
}
