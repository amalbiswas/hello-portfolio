"use client";

import { CalendarClock, Plus, ReceiptIndianRupee, Users } from "lucide-react";
import { IBM_Plex_Sans } from "next/font/google";
import { useState, type ReactNode } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { EmptyState, useToast } from "@/shared/ui/kit";
import { BillPanel } from "./Bill";
import { ClaimFile } from "./Claim";
import { defaultConfig } from "./config";
import { BillForm, FirmForm } from "./forms";
import { count, habits, rowsOf, todayList, type Desk, type Row } from "./logic";
import { Habits, Timeline } from "./parts";
import { store } from "./store";
import "./theme.css";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex", preload: false });

const TABS = [
  { hash: "", label: "Today", icon: CalendarClock },
  { hash: "#bills", label: "Bills", icon: ReceiptIndianRupee },
  { hash: "#buyers", label: "Buyers", icon: Users },
];
const goTo = (hash: string) => { window.location.hash = hash; };

export default function DuesDiplomat({ config = defaultConfig }: { config?: typeof defaultConfig }) {
  const desk = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  const [held, setHeld] = useState(0);
  const [form, setForm] = useState<"bill" | "firm" | null>(null);

  if (!desk) return <p className="p-8">Opening the desk…</p>;

  const today = todayInIndia();
  const undo = () => { store.set(desk); };
  const tab = view === "bills" || view === "claim" ? "bills" : view === "buyers" ? "buyers" : "today";
  const chosen = desk.bills.find((b) => String(b.id) === id);
  const buyerOf = (buyerId: number) => desk.buyers.find((b) => b.id === buyerId) ?? { id: buyerId, name: "Unknown buyer", contact: "there", phone: "", language: "English" as const };

  let screen: ReactNode;
  if (view === "claim" && chosen) screen = <ClaimFile bill={chosen} buyer={buyerOf(chosen.buyerId)} firm={desk.firm} brand={config} />;
  else if (tab === "buyers") screen = <Buyers desk={desk} today={today} />;
  else {
    const { act, wait } = todayList(desk, today);
    const all = rowsOf(desk, today).toSorted((a, b) => Number(a.state.kind === "settled") - Number(b.state.kind === "settled") || b.bill.delivered.localeCompare(a.bill.delivered));
    const groups = tab === "bills" ? [{ title: "", rows: all }] : [{ title: "", rows: act }, { title: "Waiting for the buyer", rows: wait }];
    // A wide screen has room for a bill beside the list, so it never starts empty.
    const beside = chosen ?? desk.bills.find((b) => b.id === held) ?? groups.flatMap((g) => g.rows)[0]?.bill;
    const late = all.filter((r) => r.state.late > 0 && r.state.owed > 0);
    screen = (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)] lg:gap-8 2xl:grid-cols-[30rem_minmax(0,1fr)]">
        <div className={`grid min-w-0 gap-5 ${chosen ? "max-lg:hidden" : ""}`}>
          <div>
            <h1 className={`text-3xl leading-tight ${tab !== "bills" && late.length ? "text-late" : ""}`}>{tab === "bills" ? "All bills" : late.length ? `${inr(late.reduce((sum, r) => sum + r.state.owed, 0))} is late` : "Nothing is late"}</h1>
            <p className="mt-1 text-quiet">{tab === "bills" ? `${count(all.filter((r) => r.state.owed > 0).length, "bill")} unpaid` : `${count(act.length, "bill")} to follow up today, most urgent first.`}</p>
            <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setForm("bill")}><Plus aria-hidden className="size-5" />Add a bill</button></MainAction>
          </div>
          {groups.every((g) => !g.rows.length) && <EmptyState text={tab === "bills" ? "No bills yet." : "Nothing to follow up today."} />}
          {groups.filter((g) => g.rows.length).map((g) => (
            <section key={g.title} aria-label={g.title || "Bills"}>
              {g.title && <h2 className="title mb-2 text-lg">{g.title}</h2>}
              <ul className="divide-y divide-line border-y border-line max-lg:-mx-4">{g.rows.map((r) => <BillRow key={r.bill.id} row={r} name={buyerOf(r.bill.buyerId).name} href={`#${tab}/${r.bill.id}`} current={r.bill.id === beside?.id} today={today} />)}</ul>
            </section>
          ))}
          <p className="text-sm text-quiet">{desk.firm.small && !desk.firm.trader && desk.firm.udyamOn ? `Due dates follow the 45-day payment law, for deliveries after your Udyam registration on ${formatDate(desk.firm.udyamOn)}.` : "Due dates follow what was agreed. The 45-day payment law isn't applied."}<button type="button" className="block min-h-11 font-semibold text-ink underline underline-offset-4" onClick={() => setForm("firm")}>Change firm details</button></p>
        </div>
        {/* Once the owner uses a bill it stays open, even when its place in the list changes. */}
        {beside && <div onClickCapture={() => setHeld(beside.id)} className={chosen ? "min-w-0" : "min-w-0 max-lg:hidden"}><BillPanel key={beside.id} bill={beside} buyer={buyerOf(beside.buyerId)} desk={desk} firmName={config.companyName} back={tab === "bills" ? "#bills" : "#"} showToast={showToast} /></div>}
      </div>
    );
  }

  return (
    <AppShell
      brand={config}
      trade="dues-diplomat"
      fonts={plex.variable}
      tabs={TABS}
      at={tab === "today" ? "" : `#${tab}`}
      onSample={() => { store.reset(); goTo(""); showToast("Sample data loaded"); }}
    >
      {screen}
      {form === "bill" && <BillForm desk={desk} close={() => setForm(null)} saved={(newId) => { setForm(null); goTo(`bills/${newId}`); showToast("Bill saved", () => { undo(); goTo("bills"); }); }} />}
      {form === "firm" && <FirmForm firm={desk.firm} close={() => setForm(null)} saved={() => { setForm(null); showToast("Firm details saved", undo); }} />}
      {toast}
    </AppShell>
  );
}

function BillRow({ row: { bill, state }, name, href, current, today }: { row: Row; name: string; href: string; current: boolean; today: string }) {
  return (
    <li>
      <a href={href} aria-current={current ? "true" : undefined} className="block px-4 py-3 hover:bg-ink/5 lg:aria-current:bg-brand/10">
        <span className="flex items-baseline justify-between gap-3"><strong className="min-w-0 font-semibold break-words">{name}</strong><strong className="shrink-0 font-semibold">{inr(state.owed || bill.amount)}</strong></span>
        <span className={`mt-0.5 block break-words ${state.kind === "broken" ? "font-semibold text-late" : "text-quiet"}`}>{state.reason}</span>
        {state.kind !== "settled" && <span className="mt-1.5 block"><Timeline bill={bill} state={state} today={today} /></span>}
      </a>
    </li>
  );
}

function Buyers({ desk, today }: { desk: Desk; today: string }) {
  const rows = rowsOf(desk, today);
  const list = desk.buyers
    .map((buyer) => { const theirs = rows.filter((r) => r.bill.buyerId === buyer.id); return { buyer, theirs, owed: theirs.reduce((sum, r) => sum + r.state.owed, 0) }; })
    .toSorted((a, b) => b.owed - a.owed);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl leading-tight">Buyers</h1>
      <p className="mt-1 text-quiet">How each one has kept their word, from the bills you have noted here.</p>
      {list.length === 0 ? <div className="mt-4"><EmptyState text="Add a bill to see its buyer here." /></div> : (
        <ul className="mt-4 divide-y divide-line border-y border-line max-lg:-mx-4">
          {list.map(({ buyer, theirs, owed }) => (
            <li key={buyer.id} className="grid gap-x-6 gap-y-1 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6">
              <div className="min-w-0"><h2 className="text-lg font-semibold break-words">{buyer.name}</h2><p className="text-quiet"><Habits {...habits(desk, buyer.id, today)} /></p></div>
              <p className="sm:text-right"><strong className="text-lg font-semibold">{inr(owed)}</strong> <span className="text-quiet sm:block">unpaid</span></p>
              <p className="flex flex-wrap gap-x-5 sm:col-span-2">{theirs.map((r) => <a key={r.bill.id} href={`#bills/${r.bill.id}`} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:decoration-2">{r.bill.no}{r.state.kind === "settled" ? ", paid" : ""}</a>)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
