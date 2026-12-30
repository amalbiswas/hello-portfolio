"use client";

import { CalendarClock, Camera, CircleCheck, FileCheck2, MessageCircle, Search, ShieldCheck, Undo2 } from "lucide-react";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Kpi, Segmented, useToast } from "@/shared/ui/kit";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, FILINGS } from "./config";
import {
  chaseMessage, dueDate, fileSize, missingDocs, nextGstDue, periodLabel, sampleClients, statusOf, workingPeriod,
  type Client, type Status,
} from "./logic";

const store = createLocalStore<Client[]>(
  "ca-doc-bot-demo",
  parseAs<Client[]>([{
    id: "string", name: "string", gstin: "string", period: (v: unknown) => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v),
    filing: (v: unknown) => typeof v === "string" && Object.hasOwn(FILINGS, v), filed: "boolean",
    uploads: [{ doc: "string", file: "string", size: "number", at: (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v)) }],
  }]),
  () => sampleClients(todayInIndia()),
);

const TONES: Record<Status, string> = {
  Pending: "bg-[#fef3c7] text-[#92400e]",
  Overdue: "bg-[#ffe4e6] text-[#be123c]",
  Received: "bg-[#dbeafe] text-[#1d4ed8]",
  Filed: "bg-[#d1fae5] text-[#065f46]",
};

export default function CaDocBot({ config = defaultConfig }: { config?: Brand }) {
  const clients = store.use();
  const hash = useHash();
  const [toast, showToast] = useToast();

  if (!clients) return <p className="p-8">Opening your clients…</p>;

  const [view, id] = hash.slice(1).split("/");
  const uploading = view === "upload";
  const update = (changed: Client) => store.set(clients.map((c) => (c.id === changed.id ? changed : c)));
  const client = clients.find((c) => c.id === id) ?? clients.find((c) => !c.filed) ?? clients[0];

  return (
    <DemoShell
      brand={config}
      headerColor="#065f46"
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
        : uploading ? <Portal key={client.id} client={client} firm={config} update={update} showToast={showToast} />
        : <Dashboard clients={clients} firm={config.companyName} update={update} showToast={showToast} />}
      {toast}
    </DemoShell>
  );
}

type Filter = "all" | "pending" | "received" | "filed";

function Dashboard({ clients, firm, update, showToast }: {
  clients: Client[];
  firm: string;
  update: (client: Client) => void;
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
  const kpis: { key: Filter; label: string; tone: string }[] = [
    { key: "all", label: "Total clients", tone: "text-ink" },
    { key: "pending", label: "Pending docs", tone: "text-amber-700" },
    { key: "received", label: "Docs received", tone: "text-blue-700" },
    { key: "filed", label: "Filed", tone: "text-emerald-700" },
  ];
  const wanted = query.trim().toLowerCase();
  const shown = lists[filter].filter((c) => `${c.name} ${c.gstin}`.toLowerCase().includes(wanted));

  return (
    <>
      <h1 className="sr-only">Client compliance</h1>
      <p className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
        <CalendarClock aria-hidden className="size-6 shrink-0" />
        <span>
          <strong className="font-bold">{due.days === 0 ? `${due.filing} is due today` : `${due.days} ${due.days === 1 ? "day" : "days"} to ${due.filing}`}</strong>
          <span className="block text-sm">Next GST due date: {formatDate(due.date)}. Extensions aren&apos;t tracked in this demo.</span>
        </span>
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(({ key, label, tone }) => (
          <Kpi key={key} label={label} tone={tone} value={lists[key].length} active={filter === key} onClick={() => setFilter(key)} />
        ))}
      </div>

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
            <Search aria-hidden className="absolute top-3.5 left-3 size-4 text-slate-500" />
            <input type="search" className="field pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </span>
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState text="No clients match." action="Show all clients" onAction={() => { setFilter("all"); setQuery(""); }} />
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 md:gap-0 md:overflow-hidden md:rounded-xl md:border md:border-line md:bg-white md:shadow-sm">
          {shown.map((client) => {
            const status = statusOf(client, today);
            const missing = missingDocs(client);
            const link = `${window.location.origin}${window.location.pathname}#upload/${client.id}`;
            return (
              <li
                key={client.id}
                className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 p-4 max-md:card md:grid-cols-[minmax(0,1fr)_8rem_minmax(0,11rem)_6rem_19rem] md:items-center md:border-t md:border-line md:first:border-0"
              >
                <div className="min-w-0">
                  <h2 className="font-bold break-words">{client.name}</h2>
                  <p className="text-sm text-quiet">{client.gstin}</p>
                </div>
                <p className="text-sm max-md:col-start-1"><strong className="block font-semibold">{client.filing}</strong><span className="text-quiet">Due {formatDate(dueDate(client.filing, client.period))}</span></p>
                <p className="text-sm max-md:col-span-2">
                  {missing.length === 0 ? <span className="text-quiet">All papers in</span>
                    : <><strong className="font-semibold">{missing.length} missing</strong><span className="block text-quiet">{missing.join(", ")}</span></>}
                </p>
                <p className="max-md:col-start-2 max-md:row-start-1"><span className={`pill ${TONES[status]}`}>{status}</span></p>
                <div className="flex gap-2 max-md:col-span-2 md:justify-end">
                  {!client.filed && missing.length > 0 && (
                    <a
                      className="btn btn-whatsapp px-3 max-md:flex-1" target="_blank" rel="noreferrer"
                      aria-label={`WhatsApp chase ${client.name}`}
                      href={whatsappLink(chaseMessage(client, firm, link))}
                      onClick={() => showToast("WhatsApp message ready")}
                    >
                      <MessageCircle aria-hidden className="size-4" />WhatsApp Chase
                    </a>
                  )}
                  <button
                    type="button" className="btn btn-outline px-3 max-md:flex-1" aria-label={`${client.filed ? "Undo filed" : "Mark filed"}: ${client.name}`}
                    onClick={() => {
                      update({ ...client, filed: !client.filed });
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
    </>
  );
}

function Portal({ client, firm, update, showToast }: {
  client: Client;
  firm: Brand;
  update: (client: Client) => void;
  showToast: (text: string) => void;
}) {
  const docs = FILINGS[client.filing];
  const missing = missingDocs(client);
  const [picked, setPicked] = useState(missing[0] ?? docs[0]);

  function add(files: { name: string; size: number }[]) {
    if (files.length === 0) return showToast("Please choose a photo or a PDF.");
    const at = new Date().toISOString();
    const changed = { ...client, uploads: [...client.uploads, ...files.map((f) => ({ doc: picked, file: f.name, size: f.size, at }))] };
    update(changed);
    showToast(`${picked} received`);
    setPicked(missingDocs(changed)[0] ?? picked);
  }

  return (
    <div className="card mx-auto max-w-md p-5 sm:p-6">
      <p className="flex items-center gap-2 border-b border-line pb-4 text-sm font-semibold text-brand">
        <ShieldCheck aria-hidden className="size-5" />{firm.companyName}, Chartered Accountants
      </p>
      <h1 className="mt-4 text-xl leading-snug font-extrabold tracking-tight">
        Hi {client.name}, please upload your {periodLabel(client.period)} {client.filing === "ITR" ? "tax papers" : "GST bills"}.
      </h1>
      <p className="mt-1 text-quiet">
        {missing.length ? `Still needed: ${missing.join(", ")}.` : "We have everything we need. Thank you."}
      </p>

      <div role="group" aria-label="What are you uploading?" className="mt-4 flex flex-wrap gap-2">
        {docs.map((doc) => (
          <button
            key={doc} type="button" aria-pressed={picked === doc} onClick={() => setPicked(doc)}
            className="btn rounded-full border-slate-300 bg-white px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
          >
            {!missing.includes(doc) && <CircleCheck aria-label="Received" className="size-4" />}{doc}
          </button>
        ))}
      </div>

      <label className="mt-4 grid min-h-40 cursor-pointer place-content-center justify-items-center gap-2 rounded-xl border-2 border-dashed border-brand bg-emerald-50 p-4 text-center font-bold text-brand hover:bg-emerald-100 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
        <Camera aria-hidden className="size-8" />
        Tap to Snap Photo or Choose PDF
        <span className="text-sm font-medium text-quiet">For {picked}</span>
        <input
          type="file" accept="image/*,application/pdf" multiple className="sr-only"
          onChange={(e) => {
            add([...(e.target.files ?? [])].filter((f) => f.type.startsWith("image/") || f.type === "application/pdf"));
            e.target.value = "";
          }}
        />
      </label>
      <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => add([{ name: `sample-${picked.toLowerCase().replace(/ /g, "-")}.pdf`, size: 212_000 }])}>
        Use a sample file instead
      </button>
      <p className="mt-2 text-sm text-quiet">In this demo, files never leave your device. Only the name, size and time are noted.</p>

      {client.uploads.length > 0 && (
        <ul aria-label="Uploaded files" className="mt-5 space-y-2">
          {client.uploads.map((upload, i) => (
            <li key={i} className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 py-1 pl-3">
              <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700" />
              <span className="min-w-0 flex-1 py-1.5 text-sm">
                <strong className="block truncate font-semibold">{upload.file}</strong>
                <span className="text-quiet">
                  {upload.doc}, {fileSize(upload.size)}, {new Date(upload.at).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" })}
                </span>
              </span>
              <button
                type="button" aria-label={`Remove ${upload.file}`} className="btn px-3 text-late hover:bg-rose-50"
                onClick={() => update({ ...client, uploads: client.uploads.filter((_, n) => n !== i) })}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
