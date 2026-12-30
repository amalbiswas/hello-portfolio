"use client";

import { Camera, CircleCheck, FileCheck2, MessageCircle, Search, ShieldCheck, Undo2 } from "lucide-react";
import { Mukta, Rozha_One } from "next/font/google";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Segmented, useToast } from "@/shared/ui/kit";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, FILINGS } from "./config";
import {
  chaseMessage, dueDate, fileSize, missingDocs, nextGstDue, periodLabel, sampleClients, statusOf, workingPeriod,
  type Client,
} from "./logic";

import { Stamp } from "./parts";
import "./theme.css";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--font-mukta" });
const rozha = Rozha_One({ subsets: ["latin"], weight: "400", variable: "--font-rozha" });

const store = createLocalStore<Client[]>(
  "ca-doc-bot-demo",
  parseAs<Client[]>([{
    id: "string", name: "string", gstin: "string", period: (v: unknown) => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v),
    filing: (v: unknown) => typeof v === "string" && Object.hasOwn(FILINGS, v), filed: "boolean",
    uploads: [{ doc: "string", file: "string", size: "number", at: (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v)) }],
  }]),
  () => sampleClients(todayInIndia()),
);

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
      trade="ca-doc-bot"
      fonts={`${mukta.variable} ${rozha.variable}`}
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
  const tabs: { key: Filter; label: string; tone: string }[] = [
    { key: "all", label: "Total clients", tone: "bg-[#fbfcf6]" },
    { key: "pending", label: "Pending docs", tone: "bg-[#ffd76a]" },
    { key: "received", label: "Docs received", tone: "bg-[#a9cdf5]" },
    { key: "filed", label: "Filed", tone: "bg-[#a5dcb5]" },
  ];
  const wanted = query.trim().toLowerCase();
  const shown = lists[filter].filter((c) => `${c.name} ${c.gstin}`.toLowerCase().includes(wanted));

  return (
    <>
      {/* Paper index tabs stick out of the top of the book. */}
      <div role="group" aria-label="Show clients" className="mt-1 grid grid-cols-4 gap-1 px-2 sm:gap-2 lg:w-3/4 lg:px-6">
        {tabs.map(({ key, label, tone }) => (
          <button
            key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
            className={`${tone} mt-3 rounded-t-md px-2 pt-2 pb-3 text-left leading-tight aria-pressed:mt-0 aria-pressed:pb-6 sm:px-4`}
          >
            <span className="display block text-3xl leading-none lg:text-4xl">{lists[key].length}</span>
            <span className="text-sm font-semibold">{label}</span>
          </button>
        ))}
      </div>
      <div className="ledger relative -mt-px px-4 pt-6 pb-8 pl-7 shadow-[0_0.75rem_0_-0.25rem_#7d0d15] sm:pl-10 lg:px-10 lg:pt-8 lg:pl-12">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 className="text-3xl leading-none lg:text-5xl">Client register</h1>
        <p className="stamp text-center text-late">
          <span className="display block text-2xl">{due.days === 0 ? `${due.filing} is due today` : `${due.days} ${due.days === 1 ? "day" : "days"} to ${due.filing}`}</span>
          Due {formatDate(due.date)}
        </p>
      </div>
      <p className="mt-3 text-sm text-quiet">Next GST due date. Extensions aren&apos;t tracked in this demo.</p>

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
        <ul className="mt-5 border-y-2 border-[#e08a8f]">
          {shown.map((client) => {
            const status = statusOf(client, today);
            const missing = missingDocs(client);
            const link = `${window.location.origin}${window.location.pathname}#upload/${client.id}`;
            return (
              <li
                key={client.id}
                className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 border-t border-line py-4 first:border-0 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)_7rem_20rem] lg:items-center"
              >
                <div className="min-w-0">
                  <h2 className="title text-xl leading-tight break-words">{client.name}</h2>
                  <p className="text-sm text-quiet">{client.gstin}</p>
                </div>
                <p className="text-sm max-lg:col-start-1"><strong className="block font-semibold">{client.filing}</strong><span className="text-quiet">Due {formatDate(dueDate(client.filing, client.period))}</span></p>
                <p className="text-sm max-lg:col-span-2">
                  {missing.length === 0 ? <span className="text-quiet">All papers in</span>
                    : <><strong className="font-semibold">{missing.length} missing</strong><span className="block text-quiet">{missing.join(", ")}</span></>}
                </p>
                <p className="max-lg:col-start-2 max-lg:row-start-1"><Stamp status={status} /></p>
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
      </div>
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
    <div className="card stitch mx-auto my-3 max-w-xl p-5 sm:p-8">
      <p className="flex items-center gap-2 border-b border-line pb-4 text-sm font-semibold text-brand">
        <ShieldCheck aria-hidden className="size-5" />{firm.companyName}, Chartered Accountants
      </p>
      <h1 className="mt-4 text-3xl leading-tight">
        Hi {client.name}, please upload your {periodLabel(client.period)} {client.filing === "ITR" ? "tax papers" : "GST bills"}.
      </h1>
      <p className="mt-1 text-quiet">
        {missing.length ? `Still needed: ${missing.join(", ")}.` : "We have everything we need. Thank you."}
      </p>

      <div role="group" aria-label="What are you uploading?" className="mt-4 flex flex-wrap gap-2">
        {docs.map((doc) => (
          <button
            key={doc} type="button" aria-pressed={picked === doc} onClick={() => setPicked(doc)}
            className="btn rounded-full border-edge bg-surface px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
          >
            {!missing.includes(doc) && <CircleCheck aria-label="Received" className="size-4" />}{doc}
          </button>
        ))}
      </div>

      <label className="mt-4 grid min-h-40 cursor-pointer place-content-center justify-items-center gap-2 rounded-(--radius) border-2 border-dashed border-brand bg-brand/5 p-4 text-center font-bold text-brand hover:bg-brand/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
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
            <li key={i} className="flex items-center gap-3 rounded-(--control-radius) border border-emerald-200 bg-emerald-50 py-1 pl-3">
              <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700" />
              <span className="min-w-0 flex-1 py-1.5 text-sm">
                <strong className="block truncate font-semibold">{upload.file}</strong>
                <span className="text-quiet">
                  {upload.doc}, {fileSize(upload.size)}, {new Date(upload.at).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" })}
                </span>
              </span>
              <button
                type="button" aria-label={`Remove ${upload.file}`} className="btn px-3 text-late hover:bg-late/10"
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
