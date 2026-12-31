"use client";

import { Check, ChevronRight, FileCheck2, MessageCircle, Minus, ReceiptText, Search, Undo2 } from "lucide-react";
import { useState } from "react";
import { formatDate, todayInIndia } from "@/shared/format";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { whatsappLink } from "@/shared/whatsapp";
import { FILINGS } from "./config";
import { chaseMessage, dueDate, missingDocs, nextGstDue, periodLabel, statusOf, type Client } from "./logic";
import { changeClient } from "./store";

type Toast = (text: string, undo?: () => void) => void;

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const billsIn = (client: Client) => client.uploads.flatMap((u) => u.bill ?? []);
const unchecked = (client: Client) => billsIn(client).filter((b) => b.state !== "approved").length;

/** One ruled row for each client, with its papers ticked or not. */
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
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  const due = nextGstDue(today);

  const inPeriod = clients.filter((c) => c.period === current);
  const owing = inPeriod.filter((c) => !c.filed && missingDocs(c).length > 0);
  const complete = inPeriod.filter((c) => statusOf(c, today) === "Received");
  const done = inPeriod.filter((c) => c.filed);
  const wanted = query.trim().toLowerCase();
  // A search looks through every client of the month, whichever list is open.
  const shown = (wanted ? inPeriod : filed ? done : ready ? complete : owing).filter((c) => `${c.name} ${c.gstin}`.toLowerCase().includes(wanted));
  const open = clients.find((c) => c.id === openId);

  const setFiled = (client: Client, value: boolean) => {
    changeClient(client.id, (c) => ({ ...c, filed: value }));
    showToast(value ? `${client.name} marked as filed` : `${client.name} reopened`, () => changeClient(client.id, (c) => ({ ...c, filed: !value })));
  };
  const remind = (client: Client, className = "") => (
    <a
      className={`btn btn-whatsapp px-3 ${className}`} target="_blank" rel="noreferrer" aria-label={`Remind ${client.name} on WhatsApp`}
      href={whatsappLink(chaseMessage(client, firm, `${window.location.origin}${window.location.pathname}#upload/${client.id}`))}
      onClick={() => { changeClient(client.id, (c) => ({ ...c, remindedOn: today })); showToast("WhatsApp message ready"); }}
    >
      <MessageCircle aria-hidden className="size-4" />Remind
    </a>
  );

  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">
        {filed ? `${count(done.length, "return")} filed` : owing.length ? `${count(owing.length, "client still owes", "clients still owe")} papers` : "Every client has sent their papers"}
      </h1>
      <p className="mt-0.5 text-quiet">
        {filed ? `For ${periodLabel(current)}` : <>{due.filing} is due {due.days === 0 ? "today" : `in ${count(due.days, "day")}`}, on {formatDate(due.date)}. Extensions aren&apos;t tracked.</>}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!filed && (
          <div role="group" aria-label="Show clients" className="flex gap-2 max-sm:w-full">
            {([["Owe papers", owing.length, false], ["Ready to file", complete.length, true]] as const).map(([label, n, value]) => (
              <button
                key={label} type="button" aria-pressed={!wanted && ready === value} onClick={() => { setReady(value); setQuery(""); }}
                className="btn rounded-full border-edge bg-surface px-4 max-sm:flex-1 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {label} {n}
              </button>
            ))}
          </div>
        )}
        <select aria-label="Filing month" className="field mt-0 w-auto max-sm:shrink-0" value={current} onChange={(e) => setPeriod(e.target.value)}>
          {periods.map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
        </select>
        <span className="relative min-w-0 flex-1 basis-40">
          <Search aria-hidden className="absolute top-3.5 left-3 size-4 text-quiet" />
          <input type="search" aria-label="Search by client name or GSTIN" placeholder="Name or GSTIN" className="field mt-0 pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
        </span>
      </div>

      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState text={wanted ? "No clients match." : filed ? "Nothing is filed for this month yet." : "No clients here."} action={wanted ? "Clear the search" : undefined} onAction={() => setQuery("")} />
        </div>
      ) : (
        <ul className="mt-3 border-y border-line bg-surface max-lg:-mx-4 lg:rounded-(--radius) lg:border">
          {shown.map((client) => {
            const missing = missingDocs(client);
            const overdue = statusOf(client, today) === "Overdue";
            const bills = unchecked(client);
            return (
              <li key={client.id} className="border-t border-line first:border-0 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
                <button type="button" onClick={() => setOpenId(client.id)} className="block w-full px-4 pt-3 pb-1.5 text-left leading-tight hover:bg-canvas lg:py-4">
                  <span className="flex items-baseline justify-between gap-3">
                    <strong className="min-w-0 text-lg leading-tight font-bold break-words">{client.name}</strong>
                    <span className="shrink-0 text-sm">{client.filing}</span>
                  </span>
                  <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {FILINGS[client.filing].map((doc) => {
                      const owed = missing.includes(doc);
                      return (
                        <span key={doc} className={`inline-flex items-center gap-1 ${owed ? "text-quiet" : "font-semibold text-brand"}`}>
                          {owed ? <Minus aria-hidden className="size-4" /> : <Check aria-hidden className="size-4" />}{doc}<span className="sr-only">{owed ? " missing" : " received"}</span>
                        </span>
                      );
                    })}
                  </span>
                </button>
                <div className="flex min-h-14 items-center justify-between gap-3 px-4 pb-2 lg:py-2">
                  <div className="min-w-0 text-sm leading-tight">
                    {overdue && <span className="block font-semibold text-late">Was due {formatDate(dueDate(client.filing, client.period))}</span>}
                    {bills > 0 ? (
                      <a href={`#check/${client.id}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand underline underline-offset-4">
                        <ReceiptText aria-hidden className="size-4 shrink-0" />{count(bills, "bill")} to check<span className="sr-only">, {client.name}</span>
                      </a>
                    ) : client.filed ? <span className="text-quiet">Filed</span>
                      : missing.length > 0 && <span className="text-quiet">{client.remindedOn ? (client.remindedOn === today ? "Reminded today" : `Reminded ${formatDate(client.remindedOn)}`) : "Not reminded yet"}</span>}
                  </div>
                  {client.filed ? <button type="button" className="btn btn-outline shrink-0 px-3" aria-label={`Reopen ${client.name}`} onClick={() => setFiled(client, false)}><Undo2 aria-hidden className="size-4" />Reopen</button>
                    : missing.length ? remind(client, "shrink-0")
                    : <button type="button" className="btn btn-primary shrink-0 px-3" aria-label={`Mark filed: ${client.name}`} onClick={() => setFiled(client, true)}><FileCheck2 aria-hidden className="size-4" />Mark filed</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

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
    </>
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
        <ul className="mt-3 border-y border-line bg-surface max-lg:-mx-4 lg:rounded-(--radius) lg:border">
          {list.map((client) => (
            <li key={client.id} className="border-t border-line first:border-0">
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
