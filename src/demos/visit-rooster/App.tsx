"use client";

import { AlarmClock, ArrowLeft, Backpack, CalendarDays, CalendarPlus, Check, ChevronRight, ExternalLink, IndianRupee, MapPin, MessageCircle, Phone, Plus } from "lucide-react";
import { Rubik } from "next/font/google";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { formatDate, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { createLocalStore, matches, parseAs, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { DayStrip, EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { CLOSE, defaultConfig, forEvents, MAX_PRICE, OPEN, TRADES, type Trade } from "./config";
import { CustomerPage } from "./Customer";
import { balance, book, callMessage, clock, dayPlan, finish, freeHours, inOrder, nextDue, planVisits, sampleVisits, startsIn, total, visitMessage, wakeUpCalls, type Call, type Repeat, type Visit } from "./logic";
import { HourPicker, StatusPill, TradeIcon } from "./parts";
import "./theme.css";

const rubik = Rubik({ subsets: ["latin"], variable: "--font-rubik", preload: false });

type Config = typeof defaultConfig;
/** Every trade keeps its own diary, so choosing another one loses nothing. */
type Saved = { trade: string; diaries: Record<string, Visit[]> };

const isDay = (v: unknown) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v);
const isHours = (v: unknown) => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= CLOSE;

const store = createLocalStore<Saved>(
  "visit-rooster-demo",
  parseAs<Saved>({
    trade: (v) => v === "" || TRADES.some((t) => t.id === v),
    diaries: (v) => typeof v === "object" && v !== null && Object.values(v).every((diary) => matches(diary, [{
      id: "number", customer: "string", phone: "string", area: "string", service: "string", date: isDay, hour: isHours, hours: isHours,
      price: "number", advance: "number", paid: "number", every: "number", planUntil: (day) => day === "" || isDay(day), done: "boolean", extra: "string", extraPrice: "number",
    }])),
  }),
  () => ({ trade: TRADES[0].id, diaries: {} }),
);

const hourNow = () => Number(timeInIndia().slice(0, 2));
const minuteNow = () => hourNow() * 60 + Number(timeInIndia().slice(3));
const goTo = (hash: string) => { window.location.hash = hash; };
const firstName = (name: string) => name.trim().split(/\s+/)[0];

export default function VisitRooster({ config = defaultConfig }: { config?: Config }) {
  const saved = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  const [, tick] = useState(0);
  // Keeps "in 40 minutes" true while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!saved) return <p className="p-8">Opening the diary…</p>;

  const today = todayInIndia();
  const trade = TRADES.find((t) => t.id === saved.trade) ?? TRADES[0];
  const visits = saved.diaries[trade.id] ?? sampleVisits(trade, today, hourNow());
  const keep = (next: Visit[]) => store.update((all) => ({ trade: all.trade || trade.id, diaries: { ...all.diaries, [trade.id]: next } }));
  const save: Save = (next, text) => { keep(next); showToast(text, () => keep(visits)); };
  const visit = visits.find((v) => String(v.id) === id);
  const asCustomer = view === "customer" && visit;
  const word = forEvents(trade) ? "booking" : "visit";
  const coming = visits.filter((v) => !v.done && v.date >= today).toSorted(inOrder)[0] ?? visits[0];

  let screen: ReactNode;
  if (view === "trades") screen = <Trades current={trade} choose={(next) => { store.update((all) => ({ ...all, trade: next.id })); goTo(""); }} />;
  else if (asCustomer) screen = <CustomerPage key={visit.id} visit={visit} visits={visits} trade={trade} company={config.companyName} save={save} showToast={showToast} />;
  else screen = <Diary key={trade.id} view={view} trade={trade} word={word} visits={visits} open={view === "visit" ? visit : undefined} config={config} save={save} showToast={showToast} />;

  return (
    <AppShell
      brand={config}
      trade="visit-rooster"
      fonts={rubik.variable}
      tabs={asCustomer ? [] : [
        { hash: "", label: "My day", icon: CalendarDays },
        { hash: "#calls", label: "Wake-up calls", icon: AlarmClock, phoneOnly: true },
        { hash: "#new", label: `New ${word}`, icon: CalendarPlus },
      ]}
      at={view === "visit" ? "" : undefined}
      other={asCustomer ? { label: "My diary", hash: `#visit/${visit.id}` } : { label: "Customer", hash: coming ? `#customer/${(visit ?? coming).id}` : "" }}
      extra={{ label: "Change trade", act: () => goTo("trades") }}
      onSample={() => { keep(sampleVisits(trade, today, hourNow())); goTo(""); showToast("Sample data loaded"); }}
    >
      {screen}
      {toast}
    </AppShell>
  );
}

function Trades({ current, choose }: { current: Trade; choose: (trade: Trade) => void }) {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl leading-tight lg:text-3xl">What work do you do?</h1>
      <p className="mt-0.5 max-w-prose text-quiet">Services, prices, reminders and things to carry change with your trade. Each trade keeps its own diary.</p>
      {[...new Set(TRADES.map((t) => t.group))].map((group) => (
        <section key={group} aria-label={group} className="mt-6">
          <h2 className="font-semibold">{group}</h2>
          <ul className="mt-2 grid border-line bg-surface max-md:-mx-4 max-md:divide-y max-md:divide-line max-md:border-y md:grid-cols-3 md:gap-2 md:bg-transparent">
            {TRADES.filter((t) => t.group === group).map((trade) => (
              <li key={trade.id}>
                <button type="button" aria-pressed={trade === current} onClick={() => choose(trade)} className="flex min-h-13 w-full items-center gap-3 border-line bg-surface px-4 py-2 text-left font-semibold hover:bg-brand/5 md:rounded-(--radius) md:border">
                  <TradeIcon id={trade.id} className="size-5 text-brand" /><span className="min-w-0 flex-1">{trade.name}</span>{trade === current && <Check aria-hidden className="size-5 text-brand" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Saves the diary and offers to undo it. */
export type Save = (visits: Visit[], text: string) => void;
/** What the "new visit" form starts with. */
type Draft = Partial<Pick<Visit, "customer" | "phone" | "area" | "service" | "date" | "hour">> & { repeat?: Repeat };
type DiaryProps = { trade: Trade; word: string; visits: Visit[]; config: Config; save: Save; showToast: (text: string) => void };

function Diary({ view, open, ...props }: DiaryProps & { view: string; open?: Visit }) {
  const { visits, config, save, showToast } = props;
  const today = todayInIndia();
  const [date, setDate] = useState(today);
  const [draft, setDraft] = useState<Draft>({});
  const [finishing, setFinishing] = useState<Visit | null>(null);
  const [paying, setPaying] = useState<{ visit: Visit; amount: number } | null>(null);
  const calls = wakeUpCalls(visits, today);
  const update = (changed: Visit, text: string) => save(visits.map((v) => (v.id === changed.id ? changed : v)), text);
  const collect = (visit: Visit, amount: number) => setPaying({ visit, amount });
  const plan = (next: Draft) => { setDraft(next); goTo("new"); };
  const adding = view === "new";
  // On a phone only one of the two columns fits.
  const second = !!open || view === "calls";

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,30rem)] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_38rem]">
        <div className={`min-w-0 ${second ? "max-lg:hidden" : ""}`}>
          {adding ? <NewVisit key={JSON.stringify(draft)} {...props} draft={{ date, ...draft }} today={today} add={(next, day, text) => { save(next, text); setDate(day); setDraft({}); goTo(""); }} />
            : <Day {...props} date={date} setDate={setDate} today={today} open={open} calls={calls} plan={plan} finish={setFinishing} />}
        </div>
        <div className={`min-w-0 ${second ? "" : "max-lg:hidden"}`}>
          {open ? <VisitPanel key={open.id} {...props} visit={open} today={today} update={update} collect={collect} finish={() => setFinishing(open)} />
            : <WakeUpCalls calls={calls} company={config.companyName} update={update} collect={collect} rebook={plan} showToast={showToast} />}
        </div>
      </div>
      {finishing && (
        <FinishVisit visit={finishing} word={props.word} close={() => setFinishing(null)} done={(visit) => {
          const left = balance(visit);
          update(visit, left > 0 ? `Finished. ${inr(left)} left to collect` : visit.every > 0 && !visit.planUntil ? `Finished. Next one is due on ${formatDate(nextDue(visit))}` : "Finished");
          setFinishing(null);
          if (left > 0) collect(visit, left);
        }} />
      )}
      {paying && (
        <UpiModal
          name={paying.visit.customer} phone={paying.visit.phone} purpose={paying.visit.service} amount={paying.amount} payee={config.companyName} upiId={config.upiId}
          close={() => setPaying(null)}
          paid={() => { update({ ...paying.visit, paid: paying.visit.paid + paying.amount }, `${inr(paying.amount)} marked as paid`); setPaying(null); }}
        />
      )}
    </>
  );
}

const mapLink = (area: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(area)}`;
const carryFor = (trade: Trade, visit: Visit) => trade.services.find((s) => s.name === visit.service)?.carry ?? [];

function Day({ visits, trade, word, config, date, setDate, today, open, calls, plan, finish, showToast }: DiaryProps & {
  date: string; setDate: (date: string) => void; today: string; open?: Visit; calls: Call[]; plan: (draft: Draft) => void; finish: (visit: Visit) => void;
}) {
  const items = dayPlan(visits, date, today, hourNow());
  const booked = items.filter((item) => "id" in item);
  const next = date === today ? booked.find((v) => !v.done) : undefined;
  const day = date === today ? "today" : `on ${new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}`;
  const later = forEvents(trade) ? visits.filter((v) => !v.done && v.date > today && v.date !== date).toSorted(inOrder).slice(0, 3) : [];
  return (
    <section aria-labelledby="day">
      <h1 id="day" className="text-2xl leading-tight lg:text-3xl">{booked.length || "No"} {booked.length === 1 ? word : `${word}s`} {day}</h1>
      <p className="mt-0.5 text-quiet">{formatDate(date)}{booked.length > 0 && `, ${inr(booked.reduce((sum, v) => sum + total(v), 0))} of work`}. {trade.name}</p>
      <DayStrip today={today} value={date} onChange={setDate} />

      {next && (
        <article aria-label={`Next ${word}`} className="mt-4 rounded-(--radius) bg-(--masthead) p-4 text-white lg:p-5">
          <p className="font-medium text-white/85">Next {word}, {startsIn(next, minuteNow())}</p>
          <h2 className="title text-2xl leading-tight break-words"><a href={`#visit/${next.id}`} className="inline-block py-2 hover:underline">{clock(next.hour)}, {next.customer}</a></h2>
          <p className="-mt-1 break-words">{next.service}, {next.area}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {next.phone && <a className="btn btn-outline min-w-24 flex-1" href={`tel:+${next.phone}`}><Phone aria-hidden className="size-4" />Call</a>}
            <a className="btn btn-outline min-w-24 flex-1" target="_blank" rel="noreferrer" href={mapLink(next.area)}><MapPin aria-hidden className="size-4" />Map</a>
            <a className="btn btn-outline min-w-24 flex-1" target="_blank" rel="noreferrer" aria-label={`Message ${next.customer} on WhatsApp`} href={whatsappLink(visitMessage(next, config.companyName), indianMobile(next.phone))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Message</a>
          </div>
          {carryFor(trade, next).length > 0 && <p className="mt-3 border-t border-white/25 pt-3"><strong className="font-semibold">Take:</strong> {carryFor(trade, next).join(", ").toLowerCase()}</p>}
          <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base lg:border-white/40" onClick={() => finish(next)}><Check aria-hidden className="size-5" />Finish {firstName(next.customer)}&apos;s {word}</button></MainAction>
        </article>
      )}

      {items.length === 0 ? <div className="mt-4"><EmptyState text={date < today ? `There were no ${word}s on this day.` : "The working day is over."} /></div> : (
        <ol className="mt-3">
          {items.filter((item) => item !== next).map((item) => "id" in item ? (
            <li key={item.id} className="grid grid-cols-[4.75rem_minmax(0,1fr)] gap-3">
              <p className="border-r-3 border-brand pt-3 pr-3 text-right text-sm font-bold whitespace-nowrap">{clock(item.hour)}</p>
              <a href={`#visit/${item.id}`} aria-current={open?.id === item.id || undefined} className="card my-1 flex items-start justify-between gap-3 px-4 py-3 hover:border-ink aria-[current]:border-brand aria-[current]:ring-1 aria-[current]:ring-brand">
                <span className="min-w-0"><strong className="block font-bold break-words">{item.customer}</strong><span className="block text-sm break-words text-quiet">{item.service}, {item.area}</span></span>
                <span className="grid shrink-0 justify-items-end gap-1"><strong className="font-bold">{total(item) ? inr(total(item)) : "In plan"}</strong>{(item.done || date < today) && <StatusPill visit={item} today={today} />}</span>
              </a>
            </li>
          ) : (
            <li key={`free-${item.from}`} className="grid grid-cols-[4.75rem_minmax(0,1fr)] gap-3">
              <p className="border-r-3 border-dotted border-edge pt-3 pr-3 text-right text-sm whitespace-nowrap text-quiet">{clock(item.from)}</p>
              <button type="button" onClick={() => plan({ date, hour: item.from })} className="my-1 flex min-h-11 items-center gap-2 rounded-(--radius) px-4 text-left text-quiet hover:bg-ink/5 hover:text-ink">
                <Plus aria-hidden className="size-4 shrink-0" />Free until {clock(item.to)}<span className="sr-only">. Add a {word}</span>
              </button>
            </li>
          ))}
        </ol>
      )}

      {later.length > 0 && (
        <section aria-labelledby="later" className="mt-5">
          <h2 id="later" className="title text-lg">Coming up</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:rounded-(--radius) lg:border">
            {later.map((v) => <li key={v.id}><a href={`#visit/${v.id}`} className="flex min-h-13 items-center justify-between gap-3 px-4 py-2 hover:bg-brand/5"><span className="min-w-0"><strong className="block font-bold break-words">{v.customer}</strong><span className="text-sm text-quiet">{v.service}</span></span><span className="shrink-0 text-right text-sm">{formatDate(v.date)}<span className="block text-quiet">{clock(v.hour)}</span></span></a></li>)}
          </ul>
        </section>
      )}
      {calls.length > 0 && (
        <a href="#calls" className="mt-4 flex items-center gap-3 rounded-(--radius) bg-accent p-4 text-[#2a1523] lg:hidden">
          <AlarmClock aria-hidden className="size-6 shrink-0" /><span className="min-w-0 flex-1"><strong className="block font-bold">{calls.length} wake-up {calls.length === 1 ? "call" : "calls"}</strong>{inr(calls.reduce((sum, call) => sum + call.amount, 0))} of work could be forgotten</span><ChevronRight aria-hidden className="size-5 shrink-0" />
        </a>
      )}
      <label className="mt-4 flex items-center gap-3 text-sm font-semibold">Another day
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="field mt-0! w-auto!" />
      </label>
    </section>
  );
}

function FinishVisit({ visit, word, close, done }: { visit: Visit; word: string; close: () => void; done: (visit: Visit) => void }) {
  const [amount, setAmount] = useState("0");
  const left = balance(visit) + (Number(amount) || 0);
  return (
    <Modal title={`Finish ${firstName(visit.customer)}'s ${word}`} onClose={close}>
      <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); done(finish(visit, String(new FormData(event.currentTarget).get("extra")).trim(), Number(amount))); }}>
        <label className="label">Parts or extra work, if any<input className="field" name="extra" maxLength={80} /></label>
        <label className="label">Price of parts or extra work (₹)<input className="field" name="amount" type="number" inputMode="numeric" min="0" max={MAX_PRICE} value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
        {visit.every > 0 && !visit.planUntil && <p className="flex gap-2 text-sm"><AlarmClock aria-hidden className="size-5 shrink-0 text-brand" />You will be reminded when the next one is due, on {formatDate(nextDue(visit))}.</p>}
        <button className="btn btn-primary min-h-12 text-base">{left > 0 ? `Finish and collect ${inr(left)}` : "Finish"}</button>
      </form>
    </Modal>
  );
}

function WakeUpCalls({ calls, company, update, collect, rebook, showToast }: {
  calls: Call[]; company: string; update: (visit: Visit, text: string) => void; collect: (visit: Visit, amount: number) => void; rebook: (draft: Draft) => void; showToast: (text: string) => void;
}) {
  const worth = calls.reduce((sum, call) => sum + call.amount, 0);
  return (
    <section aria-labelledby="calls" className="border-line bg-surface max-lg:-mx-4 max-lg:-mt-4 max-lg:border-b lg:overflow-hidden lg:rounded-(--radius) lg:border">
      <div className="flex items-center gap-3 bg-accent px-4 py-3 text-[#2a1523]">
        <AlarmClock aria-hidden className="size-7 shrink-0" />
        <div><h2 id="calls" className="title text-xl leading-tight">{calls.length || "No"} wake-up {calls.length === 1 ? "call" : "calls"}</h2><p>{calls.length === 0 ? "Nothing needs you now." : `${inr(worth)} of work could be forgotten`}</p></div>
      </div>
      <ul className="divide-y divide-line">
        {calls.map((call) => {
          const { kind, visit, amount } = call;
          const { customer, phone, area, service } = visit;
          return (
            <li key={`${kind}-${visit.id}`} className="p-4">
              <a href={`#visit/${visit.id}`} className="flex items-start justify-between gap-3 hover:underline">
                <span className="min-w-0"><span className={`text-sm font-bold ${kind === "Visit missed" ? "text-late" : "text-brand"}`}>{kind}</span><strong className="block font-bold break-words">{customer}</strong><span className="text-sm text-quiet">{service}. {call.detail}</span></span>
                {amount > 0 && <strong className="shrink-0 font-bold">{inr(amount)}</strong>}
              </a>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className="btn btn-whatsapp px-3" target="_blank" rel="noreferrer" aria-label={`Message ${customer} on WhatsApp`} href={whatsappLink(callMessage(call, company), indianMobile(phone))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Message</a>
                {(kind === "Service due" || kind === "Plan ending") && (
                  <>
                    <button type="button" className="btn btn-outline px-3" onClick={() => rebook({ customer, phone, area, service, repeat: kind === "Plan ending" ? "plan" : "remind" })}>{kind === "Plan ending" ? "Renew" : "Book visit"}</button>
                    <button type="button" className="btn px-3 text-quiet hover:bg-ink/10" onClick={() => update({ ...visit, every: 0, planUntil: "" }, `No more reminders for ${customer}`)}>Stop reminding</button>
                  </>
                )}
                {(kind === "Advance not paid" || kind === "Money to collect") && <button type="button" className="btn btn-outline px-3" onClick={() => collect(visit, amount)}><IndianRupee aria-hidden className="size-4" />Collect</button>}
                {kind === "Visit missed" && <a href={`#visit/${visit.id}`} className="btn btn-outline px-3">Move or finish</a>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function VisitPanel({ visit, visits, trade, word, config, today, update, collect, finish, save, showToast }: DiaryProps & { visit: Visit; today: string; update: (visit: Visit, text: string) => void; collect: (visit: Visit, amount: number) => void; finish: () => void }) {
  const [asking, setAsking] = useState<"move" | "cancel" | null>(null);
  const carry = carryFor(trade, visit);
  const left = balance(visit);
  const advance = visit.done ? 0 : Math.max(0, visit.advance - visit.paid);

  return (
    <section aria-labelledby="visit" className="lg:sticky lg:top-20">
      <a href="#" className="btn -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" /><span className="lg:hidden">Back to my day</span><span className="max-lg:hidden">Wake-up calls</span></a>
      <div className="card p-4 lg:p-5">
        <div className="flex items-start justify-between gap-3"><h2 id="visit" className="title min-w-0 text-2xl leading-tight break-words">{visit.customer}</h2><StatusPill visit={visit} today={today} /></div>
        <p className="mt-1 text-lg">{visit.service}</p>
        <p className="text-quiet">{formatDate(visit.date)}, {clock(visit.hour)} to {clock(visit.hour + visit.hours)}</p>
        <a className="btn btn-outline mt-3 w-full justify-start" target="_blank" rel="noreferrer" href={mapLink(visit.area)}><MapPin aria-hidden className="size-4 shrink-0" /><span className="min-w-0 break-words">{visit.area}</span><ExternalLink aria-hidden className="ml-auto size-4 shrink-0" /></a>

        {!visit.done && carry.length > 0 && (
          <div className="mt-4 rounded-(--radius) bg-canvas p-4">
            <h3 className="flex items-center gap-2 font-bold"><Backpack aria-hidden className="size-5" />Carry with you</h3>
            <ul className="mt-1">{carry.map((item) => <li key={item}><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-(--brand-primary)" />{item}</label></li>)}</ul>
          </div>
        )}

        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-4">
          <dt>{visit.planUntil ? `Yearly plan until ${formatDate(visit.planUntil)}` : visit.service}</dt><dd className="text-right">{visit.price ? inr(visit.price) : "Included"}</dd>
          {visit.extraPrice > 0 && <><dt className="min-w-0 break-words">{visit.extra || "Parts and extra work"}</dt><dd className="text-right">{inr(visit.extraPrice)}</dd></>}
          {visit.paid > 0 && <><dt>Paid</dt><dd className="text-right">{inr(visit.paid)}</dd></>}
          <dt className="text-lg font-bold">Left to pay</dt><dd className="text-right text-lg font-bold">{inr(left)}</dd>
        </dl>
        {visit.done && visit.every > 0 && !visit.planUntil && <p className="mt-3 flex items-center gap-2 font-semibold"><AlarmClock aria-hidden className="size-5 text-brand" />Next one is due on {formatDate(nextDue(visit))}</p>}

        <div className="mt-4 grid gap-2">
          {!visit.done && visit.date <= today && <button type="button" className="btn btn-primary min-h-12 text-base" onClick={finish}><Check aria-hidden className="size-5" />Finish this {word}</button>}
          {left > 0 && <button type="button" className={`btn min-h-12 ${visit.done ? "btn-primary" : "btn-outline"}`} onClick={() => collect(visit, advance || left)}><IndianRupee aria-hidden className="size-4" />Collect {inr(advance || left)}{advance > 0 && " advance"}</button>}
          {!visit.done && visit.date >= today && <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(visitMessage(visit, config.companyName), indianMobile(visit.phone))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Send a reminder</a>}
          <a className="btn btn-outline" href={`#customer/${visit.id}`}><ExternalLink aria-hidden className="size-4" />See the customer&apos;s page</a>
          {!visit.done && <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-outline" onClick={() => setAsking("move")}>Move</button><button type="button" className="btn text-late hover:bg-late/10" onClick={() => setAsking("cancel")}>Cancel {word}</button></div>}
        </div>
      </div>

      {asking === "move" && <MoveVisit visit={visit} visits={visits} today={today} close={() => setAsking(null)} move={(date, hour) => { update({ ...visit, date, hour }, `Moved to ${formatDate(date)}, ${clock(hour)}`); setAsking(null); }} />}
      {asking === "cancel" && (
        <Modal title={`Cancel this ${word}?`} onClose={() => setAsking(null)}>
          <p>{visit.customer}, {formatDate(visit.date)} at {clock(visit.hour)}.{visit.paid > 0 && ` They have paid ${inr(visit.paid)}, so agree with them what happens to it.`}{visit.planUntil && " Other visits in the yearly plan stay booked."}</p>
          <button type="button" className="btn mt-4 w-full bg-late text-white" onClick={() => { save(visits.filter((v) => v.id !== visit.id), `${firstName(visit.customer)}'s ${word} is cancelled`); goTo(""); }}>Cancel the {word}</button>
          <button type="button" className="btn btn-outline mt-2 w-full" onClick={() => setAsking(null)}>Keep it</button>
        </Modal>
      )}
    </section>
  );
}

const choices = (hours: number[]) => hours.map((hour) => ({ hour, text: clock(hour) }));

function MoveVisit({ visit, visits, today, close, move }: { visit: Visit; visits: Visit[]; today: string; close: () => void; move: (date: string, hour: number) => void }) {
  const [date, setDate] = useState(visit.date < today ? today : visit.date);
  const [picked, setPicked] = useState<number>();
  const hours = freeHours(visits, date, visit.hours, today, hourNow(), visit.id);
  const hour = picked !== undefined && hours.includes(picked) ? picked : undefined;
  return (
    <Modal title="Move this visit" onClose={close}>
      <label className="label">New day<input className="field" type="date" min={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
      <HourPicker label="New time" hours={choices(hours)} value={hour} onChange={setPicked} />
      <button type="button" className="btn btn-primary mt-4 min-h-12 w-full" disabled={hour === undefined} onClick={() => hour !== undefined && move(date, hour)}>{hour === undefined ? "Choose a time" : `Move to ${clock(hour)}`}</button>
    </Modal>
  );
}

function NewVisit({ trade, word, visits, draft, today, add, showToast }: DiaryProps & { draft: Draft; today: string; add: (visits: Visit[], date: string, text: string) => void }) {
  const [service, setService] = useState(trade.services.find((s) => s.name === draft.service) ?? trade.services[0]);
  const [repeat, setRepeat] = useState<Repeat>(draft.repeat ?? "remind");
  const [date, setDate] = useState(draft.date && draft.date >= today ? draft.date : today);
  const [picked, setPicked] = useState(draft.hour);
  const hours = freeHours(visits, date, service.hours, today, hourNow());
  const hour = picked !== undefined && hours.includes(picked) ? picked : undefined;
  const kind = service.every ? repeat : "once";
  const count = kind === "plan" ? planVisits(service) : 1;
  const months = service.every === 1 ? "month" : `${service.every} months`;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hour === undefined) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name)).trim();
    const next = book(visits, { customer: text("customer"), phone: indianMobile(text("phone")), area: text("area"), date, hour, price: Number(text("price")), service, repeat: kind }, trade, todayInIndia(), hourNow());
    if (!next) return showToast("That time is no longer free. Please pick another.");
    add(next, date, count > 1 ? `${count} ${word}s booked for the year` : `Booked for ${formatDate(date)}, ${clock(hour)}`);
  }

  return (
    <section aria-labelledby="new" className="max-w-2xl">
      <h1 id="new" className="text-2xl leading-tight lg:text-3xl">New {word}</h1>
      <p className="mt-0.5 mb-4 text-quiet">Only free hours can be chosen, so two {word}s never clash.</p>
      <form onSubmit={submit} className="grid gap-4">
        <label className="label">Customer (use a made-up name)<input className="field" name="customer" required maxLength={60} defaultValue={draft.customer} pattern=".*\S.*" title="Please fill this in" /></label>
        <label className="label">Area or address<input className="field" name="area" required maxLength={100} defaultValue={draft.area} pattern=".*\S.*" title="Please fill this in" /></label>
        <label className="label">WhatsApp number, if you like (use a made-up one)
          <input className="field" name="phone" type="tel" inputMode="tel" defaultValue={draft.phone} maxLength={16} onChange={(e) => e.target.setCustomValidity(e.target.value.trim() && !indianMobile(e.target.value) ? "Enter a 10-digit mobile number, or leave this empty." : "")} />
        </label>
        <label className="label">Service
          <select className="field" value={service.name} onChange={(e) => setService(trade.services.find((s) => s.name === e.target.value) ?? service)}>{trade.services.map((s) => <option key={s.name}>{s.name}</option>)}</select>
        </label>
        {service.every > 0 && (
          <label className="label">After this visit
            <select className="field" value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
              <option value="remind">Remind me every {months}</option>
              {service.every < 12 && <option value="plan">Yearly plan: book {planVisits(service)} visits now</option>}
              <option value="once">No reminder</option>
            </select>
          </label>
        )}
        <label className="label">{count > 1 ? "Price for the whole year (₹)" : "Price (₹)"}<input key={`${service.name}-${count}`} className="field" name="price" type="number" inputMode="numeric" min="1" max={MAX_PRICE} defaultValue={service.price * count} required /></label>
        <div>
          <label className="label">Day<input className="field" type="date" min={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} required /></label>
          <HourPicker label="Time" hours={choices(hours)} value={hour} onChange={setPicked} />
          {service.hours > 1 && <p className="mt-2 text-sm text-quiet">This takes {service.hours} hours, between {clock(OPEN)} and {clock(CLOSE)}.</p>}
        </div>
        <MainAction><button className="btn btn-primary min-h-12 w-full text-base" disabled={hour === undefined}>{hour === undefined ? "Choose a time" : count > 1 ? `Book ${count} ${word}s` : `Book ${clock(hour)}`}</button></MainAction>
      </form>
    </section>
  );
}
