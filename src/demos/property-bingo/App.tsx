"use client";

import { Building2, CalendarClock, Heart, IndianRupee, ListChecks, Plus, RefreshCw, Users, type LucideIcon } from "lucide-react";
import { Figtree, Playfair_Display } from "next/font/google";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { formatDate, formatTime, inr, todayInIndia } from "@/shared/format";
import { useHash } from "@/shared/localStore";
import { AppShell } from "@/shared/ui/AppShell";
import { EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { MAX_MESSAGE } from "@/shared/whatsapp";
import { defaultConfig } from "./config";
import { CustomerPanel } from "./Customer";
import { CustomerForm } from "./forms";
import { forCustomer, linkOpen, matchesFor, staleMessage, takeAnswers, todos, type Customer, type Desk, type Due, type Match } from "./logic";
import { draftFrom, SAMPLE_MESSAGE, type Draft } from "./needs";
import { drawing, Notice } from "./parts";
import { PlacePage, Places } from "./Places";
import { readAnswers } from "./shared";
import { SharedShortlist, ShortlistPage } from "./Shortlist";
import { edit, store, type Toast } from "./store";
import "./theme.css";
import { WhatsApp } from "./WhatsApp";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["700"], variable: "--font-playfair", preload: false });

type Config = typeof defaultConfig;

const TABS = [
  { hash: "", label: "Customers", icon: Users },
  { hash: "#properties", label: "Places", icon: Building2 },
  { hash: "#todo", label: "To do", icon: ListChecks },
  { hash: "#money", label: "Money", icon: IndianRupee },
];

const CHECK_EVERY = 5000;
/** The database answers for this many links at a time. */
const CHECK_MOST = 20;
const goTo = (hash: string) => { window.location.hash = hash; };

export default function PropertyBingo({ config = defaultConfig }: { config?: Config }) {
  const desk = store.use();
  const [view, id, picks] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  const [payingId, setPayingId] = useState<number | null>(null);
  const waiting = (desk?.customers ?? []).flatMap((c) => c.links).filter((l) => linkOpen(l)).slice(-CHECK_MOST).map((l) => l.token).join();

  const receive = useEffectEvent((came: Parameters<typeof takeAnswers>[1]) => {
    if (!desk) return;
    const { customers, news } = takeAnswers(desk.customers, came);
    if (!news.length) return;
    store.set({ ...desk, customers });
    showToast(news.map((n) => `${n.name} ${n.answer === "Liked" ? "liked" : `said "${n.answer}" to`} ${desk.places.find((p) => p.id === n.placeId)?.title ?? "a place"}`).join(". "));
  });

  const forCustomers = view === "shortlist";
  useEffect(() => {
    if (!waiting || forCustomers) return;
    const check = () => {
      // A missed check is harmless: the next one picks the answers up.
      if (!document.hidden) readAnswers(waiting.split(",")).then(receive, () => {});
    };
    check();
    const timer = setInterval(check, CHECK_EVERY);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [waiting, forCustomers]);

  if (!desk) return <p className="p-8">Opening the desk…</p>;

  const customer = desk.customers.find((c) => String(c.id) === id);
  const place = desk.places.find((p) => String(p.id) === id);
  const paying = desk.dues.find((d) => d.id === payingId);
  const active = desk.customers.find((c) => !c.done) ?? desk.customers[0];
  const seen = view === "view" && customer;

  let screen: ReactNode;
  if (forCustomers) screen = <SharedShortlist key={id} token={id ?? ""} />;
  else if (seen) screen = <SeenHere customer={seen} desk={desk} picks={picks} />;
  else if (view === "property" && place) screen = <PlacePage key={place.id} place={place} desk={desk} firm={config.companyName} showToast={showToast} />;
  else if (["customer", "property", "view"].includes(view)) screen = view === "customer" && customer ? null : <Notice title="This isn't in the demo" text="It may have been cleared when the sample data was loaded again."><a href="#" className="btn btn-primary mt-4">Back to customers</a></Notice>;
  else if (view === "properties") screen = <Places desk={desk} showToast={showToast} />;
  else if (view === "todo") screen = <Todos desk={desk} firm={config.companyName} collect={setPayingId} showToast={showToast} />;
  else if (view === "money") screen = <Money dues={desk.dues} collect={setPayingId} />;
  screen ??= <Customers desk={desk} open={(view === "customer" && customer) || active} all={view === "customers"} config={config} showToast={showToast} />;

  return (
    <AppShell
      name="PropertyBingo"
      brand={config}
      trade="property-bingo"
      fonts={`${figtree.variable} ${playfair.variable}`}
      tabs={forCustomers || seen ? [] : TABS}
      at={view === "property" ? "#properties" : ["customer", "customers"].includes(view) ? "" : undefined}
      other={forCustomers ? undefined : seen ? { label: "Broker", hash: `#customer/${seen.id}` } : active && { label: "Customer", hash: `#view/${(view === "customer" && customer ? customer : active).id}` }}
      onSample={forCustomers ? undefined : () => { store.reset(); goTo(""); showToast("Sample data loaded"); }}
    >
      {screen}
      {paying && (
        <UpiModal
          name={paying.name} phone={paying.phone} purpose={`brokerage on ${paying.place}`} amount={paying.amount} payee={config.companyName} upiId={config.upiId} close={() => setPayingId(null)}
          paid={() => { const mark = (paid: boolean) => store.update((d) => ({ ...d, dues: d.dues.map((x) => (x.id === paying.id ? { ...x, paid } : x)) })); mark(true); setPayingId(null); showToast(`${inr(paying.amount)} marked as paid`, () => mark(false)); }}
        />
      )}
      {toast}
    </AppShell>
  );
}

/** The customer's page on the broker's own device. Answers are saved here and nothing goes online. */
function SeenHere({ customer, desk, picks }: { customer: Customer; desk: Desk; picks?: string }) {
  const found = matchesFor(customer, desk.places);
  const chosen: Match[] = picks ? found.filter((m) => picks.split("-").includes(String(m.place.id))) : found.slice(0, 3);
  if (!chosen.length) return <Notice title="Nothing to show yet" text="No place suits this customer yet." />;
  // Answers may change the order, but not this page's.
  return <ShortlistPage customer={customer.name} answers={customer.answers} places={chosen.toSorted((a, b) => b.ticks - a.ticks || a.place.id - b.place.id).map((m) => ({ ...forCustomer(m), photo: m.place.photo || drawing(m.place) }))} answer={(placeId, answer) => { edit("customers", customer.id, { answers: { ...customer.answers, [placeId]: answer } }); }} />;
}

type NewDraft = Draft & { words: string };

function Customers({ desk, open, all, config, showToast }: { desk: Desk; open?: Customer; all: boolean; config: Config; showToast: Toast }) {
  const [adding, setAdding] = useState<NewDraft | "message" | "blank" | null>(null);
  const list = desk.customers.toSorted((a, b) => Number(a.done) - Number(b.done));
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(17rem,21rem)_minmax(0,1fr)] lg:gap-8 2xl:grid-cols-[28rem_minmax(0,1fr)]">
      <section aria-labelledby="customers" className={`min-w-0 lg:sticky lg:top-20 ${all ? "" : "max-lg:hidden"}`}>
        <div className="flex items-center justify-between gap-3"><h2 id="customers" className="title text-2xl lg:text-xl">{list.length} {list.length === 1 ? "customer" : "customers"}</h2><button type="button" className="btn btn-outline px-3" onClick={() => setAdding("message")}><Plus aria-hidden className="size-4" />New</button></div>
        <ul className="mt-3 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:overflow-hidden lg:rounded-(--radius) lg:border">
          {list.map((c) => {
            const best = matchesFor(c, desk.places)[0];
            return (
              <li key={c.id}>
                <a href={`#customer/${c.id}`} aria-current={c === open ? "true" : undefined} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2.5 hover:bg-ink/5 lg:aria-current:bg-brand/10">
                  <span className="min-w-0"><strong className="block font-bold break-words">{c.name}</strong><span className="text-sm text-quiet">{c.needs.deal === "Rent" ? "Rent" : "Buy"}{c.needs.areas.length > 0 && `, ${c.needs.areas.join(" or ")}`}</span></span>
                  <span className="shrink-0 text-right text-sm text-quiet">{c.done ? "Deal closed" : best ? <>Best fits<strong className="block text-base font-bold text-ink">{best.ticks} of {best.cells.length}</strong></> : "No match yet"}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      <div className={`min-w-0 ${all ? "max-lg:hidden" : ""}`}>
        <nav aria-label="Customers" className="-mx-4 -mt-4 mb-3 flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 lg:hidden">
          <button type="button" className="btn shrink-0 px-2 text-brand" onClick={() => setAdding("message")}><Plus aria-hidden className="size-4" />New</button>
          {list.slice(0, 8).map((c) => <a key={c.id} href={`#customer/${c.id}`} aria-current={c === open ? "true" : undefined} className="flex min-h-12 min-w-11 shrink-0 items-center justify-center border-b-3 border-transparent px-2 font-semibold whitespace-nowrap text-quiet aria-current:border-brand aria-current:text-ink">{c.name}</a>)}
          <a href="#customers" className="btn shrink-0 px-2 text-brand">See all {list.length}</a>
        </nav>
        {open ? <CustomerPanel key={open.id} customer={open} desk={desk} config={config} showToast={showToast} /> : <EmptyState text="No customers yet." action="Add a customer" onAction={() => setAdding("message")} />}
      </div>
      {adding === "message" && <Modal title="New customer" onClose={() => setAdding(null)}><Paste onRead={setAdding} byHand={() => setAdding("blank")} /></Modal>}
      {adding && adding !== "message" && <CustomerForm draft={adding === "blank" ? undefined : adding} close={() => setAdding(null)} saved={(id) => { setAdding(null); goTo(`customer/${id}`); showToast("Customer saved", () => { store.update((d) => ({ ...d, customers: d.customers.filter((c) => c.id !== id) })); goTo(""); }); }} />}
    </div>
  );
}

function Paste({ onRead, byHand }: { onRead: (draft: NewDraft) => void; byHand: () => void }) {
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");

  async function read() {
    setReading(true);
    setNote("");
    try {
      const response = await fetch("/api/needs", { method: "POST", body: JSON.stringify({ message }) });
      const answer = await response.json();
      if (!response.ok) return setNote(answer.error.replace("fill in the form below", "add the customer by hand"));
      const draft = draftFrom(answer, message);
      if (!draft) return setNote("This message doesn't say what property is wanted. You can add the customer by hand.");
      onRead({ ...draft, words: message.trim() });
    } catch {
      setNote("The message couldn't be read just now. Try again in a minute, or add the customer by hand.");
    } finally {
      setReading(false);
    }
  }

  return (
    <>
      <label className="label">Paste the customer&apos;s message<textarea className="field py-2" rows={4} maxLength={MAX_MESSAGE} value={message} readOnly={reading} aria-describedby="paste-privacy" placeholder="2 BHK on rent near Salt Lake, max 25k…" onChange={(e) => setMessage(e.target.value)} /></label>
      <p id="paste-privacy" className="mt-2 text-sm text-quiet">Cloudflare&apos;s AI reads the message, so use made-up details.</p>
      <p role="status" className={note ? "mt-2 font-semibold" : ""}>{note}</p>
      <button type="button" className="btn btn-primary mt-3 min-h-12 w-full text-base" disabled={reading || !message.trim()} onClick={read}>{reading ? "Reading the message…" : "Find matches"}</button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline px-2" disabled={reading} onClick={() => setMessage(SAMPLE_MESSAGE)}>Use a sample</button>
        <button type="button" className="btn btn-outline px-2" disabled={reading} onClick={byHand}>Add by hand</button>
      </div>
    </>
  );
}

function Todos({ desk, firm, collect, showToast }: { desk: Desk; firm: string; collect: (id: number) => void; showToast: Toast }) {
  const list = todos(desk, todayInIndia());
  const row = (key: string, Icon: LucideIcon, text: ReactNode, action: ReactNode) => <li key={key} className="flex items-center gap-3 px-4 py-3"><Icon aria-hidden className="size-5 shrink-0 text-accent" /><p className="min-w-0 flex-1 break-words">{text}</p>{action}</li>;
  return (
    <section aria-labelledby="todo" className="mx-auto max-w-4xl">
      <h1 id="todo" className="text-2xl leading-tight lg:text-3xl">{list.length ? `${list.length} ${list.length === 1 ? "thing" : "things"} to do today` : "Nothing left to do today"}</h1>
      <p className="mt-0.5 text-quiet">Visits first, then likes, money and owners to ask again.</p>
      {list.length > 0 && <ul className="mt-4 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:rounded-(--radius) lg:border">
        {list.map((t) => {
          if (t.kind === "visit") return row(`v${t.customer.id}-${t.visit.id}`, CalendarClock, <><strong className="font-bold">{t.late ? "How did the visit go?" : `Visit at ${formatTime(t.visit.time)}`}</strong> {t.customer.name}, {t.place.title}</>, <a href={`#customer/${t.customer.id}`} className="btn btn-outline px-3">Open</a>);
          if (t.kind === "liked") return row(`l${t.customer.id}-${t.place.id}`, Heart, <><strong className="font-bold">{t.customer.name}</strong> liked {t.place.title}</>, <a href={`#customer/${t.customer.id}`} className="btn btn-outline px-3">Open</a>);
          if (t.kind === "due") return row(`d${t.due.id}`, IndianRupee, <><strong className="font-bold">{inr(t.due.amount)} due</strong> from {t.due.name}</>, <button type="button" className="btn btn-outline px-3" onClick={() => collect(t.due.id)}>Collect</button>);
          return row(`s${t.place.id}`, RefreshCw, <><a href={`#property/${t.place.id}`} className="-my-3 inline-block py-3 font-bold hover:underline">{t.place.title}</a> not confirmed for {t.days} days</>, <WhatsApp className="px-3" label="Ask" about={t.place.title} phone={t.place.ownerPhone} text={staleMessage(t.place, firm)} showToast={showToast} />);
        })}
      </ul>}
    </section>
  );
}

function Money({ dues, collect }: { dues: Due[]; collect: (id: number) => void }) {
  const today = todayInIndia();
  const sum = (paid: boolean) => dues.filter((d) => d.paid === paid).reduce((total, d) => total + d.amount, 0);
  const list = dues.toSorted((a, b) => Number(a.paid) - Number(b.paid) || a.due.localeCompare(b.due));
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl leading-tight lg:text-3xl">{inr(sum(false))} of brokerage to collect</h1>
      <p className="mt-0.5 text-quiet">{inr(sum(true))} received so far</p>
      {list.length === 0 ? <div className="mt-4"><EmptyState text="Close a deal to add its brokerage here." /></div> : (
        <ul className="mt-4 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:rounded-(--radius) lg:border">
          {list.map((d) => (
            <li key={d.id} className="grid gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_8rem] sm:items-center">
              <p className="min-w-0"><strong className="block text-lg font-bold break-words">{d.name}</strong><span className="text-quiet">{d.from}, {d.place}</span></p>
              <p className="sm:text-right"><strong className="text-lg font-bold">{inr(d.amount)}</strong><span className={`block text-sm ${!d.paid && d.due < today ? "font-semibold text-late" : "text-quiet"}`}>{d.paid ? "Paid" : `${d.due < today ? "Was due" : "Due"} on ${formatDate(d.due)}`}</span></p>
              {!d.paid && <button type="button" className="btn btn-outline" onClick={() => collect(d.id)}><IndianRupee aria-hidden className="size-4" />Collect</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
