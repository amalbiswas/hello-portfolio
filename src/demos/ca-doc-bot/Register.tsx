"use client";

import { CalendarDays, ChevronRight, FileCheck2, MessageCircle, ReceiptText, Search, Undo2 } from "lucide-react";
import { useState } from "react";
import { addDays, formatDate, todayInIndia } from "@/shared/format";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { whatsappLink } from "@/shared/whatsapp";
import { chaseMessage, dueDate, missingDocs, nextGstDue, periodLabel, statusOf, type Client } from "./logic";
import { changeClient } from "./store";

type Toast = (text: string, undo?: () => void) => void;

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const billsIn = (client: Client) => client.uploads.flatMap((u) => u.bill ?? []);
const unchecked = (client: Client) => billsIn(client).filter((b) => b.state !== "approved").length;

/** The next due date in its week, then each client with what is missing. */
export function Register({ clients, firm, filed, period, setPeriod, showToast }: {
  clients: Client[];
  firm: string;
  /** Shows the returns already filed instead of the work still to do. */
  filed: boolean;
  period: string;
  setPeriod: (period: string) => void;
  showToast: Toast;
}) {
  const today = todayInIndia();
  const periods = [...new Set(clients.map((c) => c.period))].sort().reverse();
  const current = periods.includes(period) ? period : periods[0];
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  const due = nextGstDue(today);

  const inPeriod = clients.filter((c) => c.period === current);
  const owing = inPeriod.filter((c) => !c.filed && missingDocs(c).length > 0);
  const complete = inPeriod.filter((c) => statusOf(c, today) === "Received");
  const done = inPeriod.filter((c) => c.filed);
  const wanted = query.trim().toLowerCase();
  const found = (list: Client[]) => list.filter((c) => `${c.name} ${c.gstin}`.toLowerCase().includes(wanted));
  // A search looks through every client of the month, whichever page is open.
  const groups = ([["Papers to come", owing], ["Ready to file", complete], ["Filed", done]] as const)
    .filter(([title]) => wanted || (title === "Filed") === filed).map(([title, list]) => ({ title, list: found(list) })).filter((g) => g.list.length);
  const week = Array.from({ length: 7 }, (_, i) => addDays(due.date, i - ((new Date(due.date).getUTCDay() + 6) % 7)));
  const open = clients.find((c) => c.id === openId);

  const setFiled = (client: Client, value: boolean) => {
    changeClient(client.id, (c) => ({ ...c, filed: value }));
    showToast(value ? `${client.name} marked as filed` : `${client.name} reopened`, () => changeClient(client.id, (c) => ({ ...c, filed: !value })));
  };
  const remind = (client: Client, className = "") => (
    <a
      className={`btn note px-3 hover:bg-[#e2e6e0] ${className}`} target="_blank" rel="noreferrer" aria-label={`Remind ${client.name} on WhatsApp`}
      href={whatsappLink(chaseMessage(client, firm, `${window.location.origin}${window.location.pathname}#upload/${client.id}`))}
      onClick={() => { changeClient(client.id, (c) => ({ ...c, remindedOn: today })); showToast("WhatsApp message ready"); }}
    >
      <MessageCircle aria-hidden className="size-4 text-[#128c4a]" />Nudge
    </a>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-8">
      <div className="grid min-w-0 gap-3 lg:sticky lg:top-20">
        <h1 className={`text-2xl leading-tight ${filed ? "" : "sr-only"}`}>{filed ? `${count(done.length, "return")} filed for ${periodLabel(current)}` : "Papers and due dates"}</h1>
        {!filed && (
          <>
            <p className="note flex items-center gap-3 p-3 leading-snug font-semibold"><CalendarDays aria-hidden className="size-6 shrink-0" />{due.filing} is due {due.days === 0 ? "today" : `on ${formatDate(due.date)}, ${count(due.days, "day")} left`}</p>
            <ol aria-label="Week of the due date" className="card grid grid-cols-7 overflow-hidden text-center">
              {week.map((day) => <li key={day} className="pb-2"><span className="block bg-[#eef0ec] py-1.5 text-sm text-quiet">{new Date(day).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</span><span className={`mx-auto mt-2 grid size-10 place-items-center rounded-md text-lg font-semibold ${day === due.date ? "bg-late text-white" : day === today ? "border-2 border-brand" : ""}`}>{Number(day.slice(8))}</span></li>)}
            </ol>
          </>
        )}
        <div className="flex gap-2 lg:grid">
          <select aria-label="Filing month" className="field mt-0 w-auto shrink-0" value={current} onChange={(e) => setPeriod(e.target.value)}>
            {periods.map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
          </select>
          <span className="relative min-w-0 flex-1">
            <Search aria-hidden className="absolute top-3.5 left-3 size-4 text-quiet" />
            <input type="search" aria-label="Search by client name or GSTIN" placeholder="Name or GSTIN" className="field mt-0 pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </span>
        </div>
        {!filed && <p className="bg-canvas text-sm text-quiet max-lg:hidden">Standard due dates. Extensions aren&apos;t tracked.</p>}
      </div>

      <div className="grid min-w-0 gap-6">
        {groups.length === 0 && <EmptyState text={wanted ? "No clients match." : filed ? "Nothing is filed for this month yet." : "No papers to chase and nothing to file."} action={wanted ? "Clear the search" : undefined} onAction={() => setQuery("")} />}
        {groups.map(({ title, list }) => (
          <section key={title} aria-labelledby={title.replace(/ /g, "-")}>
            <h2 id={title.replace(/ /g, "-")} className="title text-lg leading-tight">{title} ({list.length})</h2>
            <ul className="mt-2 grid gap-2.5 xl:grid-cols-2">
              {list.map((client) => {
                const missing = missingDocs(client);
                const overdue = statusOf(client, today) === "Overdue";
                const bills = unchecked(client);
                return (
                  <li key={client.id} className="card flex flex-wrap items-center gap-x-3 px-4 py-2.5">
                    <button type="button" onClick={() => setOpenId(client.id)} className="min-h-11 min-w-0 flex-1 text-left leading-snug hover:underline">
                      <strong className="block text-lg leading-tight font-bold break-words">{client.name}</strong>
                      <span className={missing.length ? "text-late" : "text-good"}>{client.filed ? `${client.filing} filed` : missing.length ? `Missing ${missing.join(", ")}` : `${client.filing}, all papers in`}</span>
                    </button>
                    {client.filed ? <button type="button" className="btn btn-outline shrink-0 px-3" aria-label={`Reopen ${client.name}`} onClick={() => setFiled(client, false)}><Undo2 aria-hidden className="size-4" />Reopen</button>
                      : missing.length ? remind(client, "shrink-0")
                      : <button type="button" className="btn btn-pass shrink-0 px-3" aria-label={`Mark filed: ${client.name}`} onClick={() => setFiled(client, true)}><FileCheck2 aria-hidden className="size-4" />Mark filed</button>}
                    {(overdue || bills > 0 || (missing.length > 0 && client.remindedOn)) && (
                      <p className="flex w-full flex-wrap items-center gap-x-4 text-sm">
                        {overdue && <span className="font-semibold text-late">Was due {formatDate(dueDate(client.filing, client.period))}</span>}
                        {missing.length > 0 && client.remindedOn && <span className="text-quiet">{client.remindedOn === today ? "Nudged today" : `Nudged ${formatDate(client.remindedOn)}`}</span>}
                        {bills > 0 && <a href={`#check/${client.id}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4"><ReceiptText aria-hidden className="size-4 shrink-0" />{count(bills, "bill")} to check<span className="sr-only">, {client.name}</span></a>}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {open && (
        <Modal key={open.id} title={open.name} onClose={() => setOpenId("")}>
          <p>GSTIN {open.gstin}</p>
          <p className="text-quiet">{open.filing} for {periodLabel(open.period)}, due {formatDate(dueDate(open.filing, open.period))}</p>
          <p className="mt-2">{open.filed ? "Filed." : missingDocs(open).length ? `Still needed: ${missingDocs(open).join(", ")}.` : "All papers are in."}</p>
          <div className="mt-4 grid gap-2">
            {!open.filed && missingDocs(open).length > 0 && remind(open)}
            {billsIn(open).length > 0 && <a href={`#check/${open.id}`} className="btn btn-outline"><ReceiptText aria-hidden className="size-4" />{unchecked(open) ? `Check ${count(unchecked(open), "bill")}` : "See approved bills"}</a>}
            <button type="button" className="btn btn-outline" onClick={() => { setFiled(open, !open.filed); setOpenId(""); }}>
              {open.filed ? <><Undo2 aria-hidden className="size-4" />Reopen</> : <><FileCheck2 aria-hidden className="size-4" />Mark filed</>}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Every client whose purchase bills were photographed, those with work first. */
export function BillList({ clients }: { clients: Client[] }) {
  const list = clients.filter((c) => billsIn(c).length).sort((a, b) => Number(!unchecked(a)) - Number(!unchecked(b)) || b.period.localeCompare(a.period));
  const total = list.reduce((sum, c) => sum + unchecked(c), 0);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl leading-tight lg:text-3xl">{total ? `${count(total, "bill")} to check` : "No bills to check"}</h1>
      <p className="mt-0.5 text-quiet">AI reads each photo. You compare it and approve.</p>
      {list.length === 0 ? <div className="mt-4"><EmptyState text="No photos of purchase bills yet." /></div> : (
        <ul className="mt-3 grid gap-2.5">
          {list.map((client) => (
            <li key={client.id} className="card overflow-hidden">
              <a href={`#check/${client.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2 leading-tight hover:bg-canvas">
                <span className="min-w-0 flex-1">
                  <strong className="block text-lg leading-tight font-bold break-words">{client.name}</strong>
                  <span className="text-sm text-quiet">{periodLabel(client.period)}</span>
                </span>
                <span className="text-sm font-semibold">{unchecked(client) ? `${unchecked(client)} to check` : "All approved"}</span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-quiet" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
