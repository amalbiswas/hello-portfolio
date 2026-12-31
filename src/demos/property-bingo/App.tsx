"use client";

import { ArrowLeft, CalendarClock, ClipboardPaste, Heart, IndianRupee, Plus, RefreshCw, type LucideIcon } from "lucide-react";
import { Figtree } from "next/font/google";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { formatDate, formatTime, inr, todayInIndia } from "@/shared/format";
import { useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Segmented, useToast } from "@/shared/ui/kit";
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
import { edit, store } from "./store";
import "./theme.css";
import { WhatsApp } from "./WhatsApp";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

type Config = typeof defaultConfig;
type Tab = "" | "properties" | "money";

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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, id]);

  if (!desk) return <p className="p-8">Opening the desk…</p>;

  const customer = desk.customers.find((c) => String(c.id) === id);
  const place = desk.places.find((p) => String(p.id) === id);
  const paying = desk.dues.find((d) => d.id === payingId);
  const tab: Tab = view === "properties" || view === "property" ? "properties" : view === "money" ? "money" : "";
  const seen = view === "view" && customer;

  let screen: ReactNode;
  if (forCustomers) screen = <SharedShortlist key={id} token={id ?? ""} />;
  else if (seen) screen = <SeenHere customer={seen} desk={desk} picks={picks} />;
  else if (view === "property" && place) screen = <PlacePage key={place.id} place={place} desk={desk} firm={config.companyName} showToast={showToast} />;
  else if (["customer", "property", "view"].includes(view)) screen = view === "customer" && customer ? null : <Notice title="This isn't in the demo" text="It may have been cleared when the sample data was loaded again."><a href="#" className="btn btn-primary mt-4">Back to customers</a></Notice>;
  else if (tab === "properties") screen = <Places desk={desk} showToast={showToast} />;
  else if (tab === "money") screen = <Money dues={desk.dues} collect={setPayingId} />;
  screen ??= <Customers desk={desk} open={view === "customer" ? customer : undefined} config={config} collect={setPayingId} showToast={showToast} />;

  return (
    <DemoShell
      brand={config}
      trade="property-bingo"
      fonts={figtree.variable}
      tagline={forCustomers || seen ? "Your shortlist" : "Customers, properties and brokerage"}
      onSample={forCustomers ? undefined : () => { store.reset(); goTo(""); showToast("Sample data loaded"); }}
      controls={forCustomers ? undefined : seen ? <a href={`#customer/${seen.id}`} className="btn btn-outline"><ArrowLeft aria-hidden className="size-4" />Broker</a>
        : <Segmented<Tab> onDark label="Section" value={tab} onChange={goTo} options={[{ value: "", label: "Customers" }, { value: "properties", label: "Properties" }, { value: "money", label: "Money" }]} />}
    >
      {screen}
      {paying && (
        <UpiModal
          name={paying.name} phone={paying.phone} purpose={`brokerage on ${paying.place}`} amount={paying.amount} payee={config.companyName} upiId={config.upiId} close={() => setPayingId(null)}
          paid={() => { store.update((d) => ({ ...d, dues: d.dues.map((x) => (x.id === paying.id ? { ...x, paid: true } : x)) })); setPayingId(null); showToast(`${inr(paying.amount)} marked as paid`); }}
        />
      )}
      {toast}
    </DemoShell>
  );
}

/** The customer's page on the broker's own device. Answers are saved here and nothing goes online. */
function SeenHere({ customer, desk, picks }: { customer: Customer; desk: Desk; picks?: string }) {
  const found = matchesFor(customer, desk.places);
  const chosen: Match[] = picks ? found.filter((m) => picks.split("-").includes(String(m.place.id))) : found.slice(0, 3);
  if (!chosen.length) return <Notice title="Nothing to show yet" text="No property suits this customer." />;
  // Answers may change the order, but not this page's.
  return <ShortlistPage customer={customer.name} answers={customer.answers} places={chosen.toSorted((a, b) => b.ticks - a.ticks || a.place.id - b.place.id).map((m) => ({ ...forCustomer(m), photo: m.place.photo || drawing(m.place) }))} answer={(placeId, answer) => edit("customers", customer.id, { answers: { ...customer.answers, [placeId]: answer } })} />;
}

type DeskProps = { desk: Desk; config: Config; collect: (id: number) => void; showToast: (text: string) => void };

function Customers({ desk, open, config, collect, showToast }: DeskProps & { open?: Customer }) {
  const [form, setForm] = useState<Draft | "blank" | null>(null);
  const list = desk.customers.toSorted((a, b) => Number(a.done) - Number(b.done));
  // A wide screen has room for a customer beside the list, so it never starts empty.
  const beside = open ?? list[0];
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(19rem,24rem)_minmax(0,1fr)] lg:gap-8 2xl:grid-cols-[30rem_minmax(0,1fr)]">
      <div className={`grid min-w-0 gap-5 ${open ? "max-lg:hidden" : ""}`}>
        <Paste onRead={setForm} />
        <Todos desk={desk} firm={config.companyName} collect={collect} showToast={showToast} />
        <section aria-labelledby="customers">
          <div className="flex items-center justify-between gap-3"><h2 id="customers" className="title text-xl">Customers</h2><button type="button" className="btn btn-outline px-3" onClick={() => setForm("blank")}><Plus aria-hidden className="size-4" />Add by hand</button></div>
          {list.length === 0 ? <div className="mt-3"><EmptyState text="No customers yet." /></div> : (
            <ul className="card mt-3 divide-y divide-line overflow-hidden">
              {list.map((c) => {
                const best = matchesFor(c, desk.places)[0];
                return (
                  <li key={c.id}>
                    <a href={`#customer/${c.id}`} aria-current={c === beside ? "true" : undefined} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-ink/5 lg:aria-current:bg-brand/10">
                      <span className="min-w-0"><strong className="block font-bold break-words">{c.name}</strong><span className="text-sm text-quiet">{c.needs.deal === "Rent" ? "Rent" : "Buy"}{c.needs.areas.length > 0 && `, ${c.needs.areas.join(" or ")}`}</span></span>
                      <span className="shrink-0 text-right text-sm">{c.done ? "Deal closed" : best ? <><strong className="block text-base font-bold">{best.ticks} of {best.cells.length}</strong>best match</> : "No match yet"}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      {beside && <div className={open ? "min-w-0" : "min-w-0 max-lg:hidden"}><CustomerPanel key={beside.id} customer={beside} desk={desk} config={config} showToast={showToast} /></div>}
      {form && <CustomerForm draft={form === "blank" ? undefined : form} close={() => setForm(null)} saved={(id) => { setForm(null); goTo(`customer/${id}`); showToast("Customer saved"); }} />}
    </div>
  );
}

function Paste({ onRead }: { onRead: (draft: Draft) => void }) {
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
      setMessage("");
      onRead(draft);
    } catch {
      setNote("The message couldn't be read just now. Try again in a minute, or add the customer by hand.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section aria-labelledby="paste" className="card p-4">
      <div className="flex items-center justify-between gap-3"><h2 id="paste" className="title text-xl">New customer</h2><button type="button" className="btn btn-outline px-3" disabled={reading} onClick={() => setMessage(SAMPLE_MESSAGE)}>Use a sample</button></div>
      <label className="label mt-3">Paste the customer&apos;s message<textarea className="field py-2" rows={3} maxLength={MAX_MESSAGE} value={message} readOnly={reading} aria-describedby="paste-privacy" placeholder="2 BHK on rent near Salt Lake, max 25k…" onChange={(e) => setMessage(e.target.value)} /></label>
      <button type="button" className="btn btn-primary mt-3 min-h-12 w-full" disabled={reading || !message.trim()} onClick={read}><ClipboardPaste aria-hidden className="size-4" />{reading ? "Reading the message…" : "Find matches"}</button>
      <p id="paste-privacy" className="mt-2 text-sm text-quiet">Cloudflare&apos;s AI reads the message, so use made-up details.</p>
      <p role="status" className={note ? "mt-2 font-semibold" : ""}>{note}</p>
    </section>
  );
}

function Todos({ desk, firm, collect, showToast }: Omit<DeskProps, "config"> & { firm: string }) {
  const list = todos(desk, todayInIndia());
  if (!list.length) return null;
  const row = (key: string, Icon: LucideIcon, text: ReactNode, action: ReactNode) => <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"><Icon aria-hidden className="size-5 shrink-0 text-accent" /><p className="min-w-0 flex-1 basis-36 break-words">{text}</p>{action}</li>;
  return (
    <section aria-labelledby="todo" className="card overflow-hidden">
      <h2 id="todo" className="title border-b-3 border-accent px-4 py-3 text-xl">To do today</h2>
      <ul className="divide-y divide-line">
        {list.map((t) => {
          if (t.kind === "visit") return row(`v${t.customer.id}-${t.visit.id}`, CalendarClock, <><strong className="font-bold">{t.late ? "How did the visit go?" : `Visit at ${formatTime(t.visit.time)}`}</strong> {t.customer.name}, {t.place.title}</>, <a href={`#customer/${t.customer.id}`} className="btn btn-outline px-3">Open</a>);
          if (t.kind === "liked") return row(`l${t.customer.id}-${t.place.id}`, Heart, <><strong className="font-bold">{t.customer.name}</strong> liked {t.place.title}</>, <a href={`#customer/${t.customer.id}`} className="btn btn-outline px-3">Open</a>);
          if (t.kind === "due") return row(`d${t.due.id}`, IndianRupee, <><strong className="font-bold">{inr(t.due.amount)} due</strong> from {t.due.name}</>, <button type="button" className="btn btn-outline px-3" onClick={() => collect(t.due.id)}>Collect</button>);
          return row(`s${t.place.id}`, RefreshCw, <><a href={`#property/${t.place.id}`} className="font-bold hover:underline">{t.place.title}</a> not confirmed for {t.days} days</>, <WhatsApp className="px-3" label="Ask" about={t.place.title} phone={t.place.ownerPhone} text={staleMessage(t.place, firm)} showToast={showToast} />);
        })}
      </ul>
    </section>
  );
}

function Money({ dues, collect }: { dues: Due[]; collect: (id: number) => void }) {
  const today = todayInIndia();
  const sum = (paid: boolean) => dues.filter((d) => d.paid === paid).reduce((total, d) => total + d.amount, 0);
  const list = dues.toSorted((a, b) => Number(a.paid) - Number(b.paid) || a.due.localeCompare(b.due));
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl leading-tight">Brokerage</h1>
      <p className="mt-1 text-quiet"><strong className="font-bold text-ink">{inr(sum(false))} to collect</strong>, {inr(sum(true))} received</p>
      {list.length === 0 ? <div className="mt-4"><EmptyState text="Close a deal to add its brokerage here." /></div> : (
        <ul className="card mt-4 divide-y divide-line">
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
