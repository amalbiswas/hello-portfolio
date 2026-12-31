"use client";

import { AlarmClock, ArrowLeft, Backpack, Check, ExternalLink, IndianRupee, MapPin, MessageCircle, Plus } from "lucide-react";
import { Rubik } from "next/font/google";
import { useEffect, useState, type FormEvent } from "react";
import { formatDate, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { createLocalStore, matches, parseAs, useHash } from "@/shared/localStore";
import { DayStrip, DemoShell, EmptyState, Modal, Segmented, useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { CLOSE, defaultConfig, MAX_PRICE, OPEN, TRADES, type Trade } from "./config";
import { CustomerPage } from "./Customer";
import { balance, book, callMessage, clock, dayPlan, finish, freeHours, nextDue, planVisits, sampleVisits, total, visitMessage, wakeUpCalls, type Call, type Repeat, type Visit } from "./logic";
import { HourPicker, StatusPill, TradeIcon } from "./parts";
import "./theme.css";

const rubik = Rubik({ subsets: ["latin"], variable: "--font-rubik" });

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
  () => ({ trade: "", diaries: {} }),
);

const hourNow = () => Number(timeInIndia().slice(0, 2));

export default function VisitRooster({ config = defaultConfig }: { config?: Config }) {
  const saved = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, id]);

  if (!saved) return <p className="p-8">Opening the diary…</p>;

  const trade = TRADES.find((t) => t.id === saved.trade);
  const visits = trade ? saved.diaries[trade.id] ?? sampleVisits(trade, todayInIndia()) : [];
  const save = (next: Visit[]) => store.set({ ...saved, diaries: { ...saved.diaries, [saved.trade]: next } });
  const visit = visits.find((v) => String(v.id) === id);
  const picking = !trade || view === "trades";
  const asCustomer = !picking && view === "customer" && visit;

  return (
    <DemoShell
      brand={config}
      trade="visit-rooster"
      fonts={rubik.variable}
      tagline={picking ? "Visits, reminders and payments" : trade.name}
      onSample={() => {
        if (trade) save(sampleVisits(trade, todayInIndia()));
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
      controls={asCustomer ? <a href={`#visit/${visit.id}`} className="btn btn-outline"><ArrowLeft aria-hidden className="size-4" />My diary</a>
        : !picking && <a href="#trades" className="btn btn-outline"><TradeIcon id={trade.id} className="size-4" />Change trade</a>}
    >
      {picking ? <Trades current={trade} choose={(next) => {
        store.set({ trade: next.id, diaries: { ...saved.diaries, [next.id]: saved.diaries[next.id] ?? sampleVisits(next, todayInIndia()) } });
        // A visit's address means something else in another trade's diary.
        if (trade) window.location.hash = "";
      }} />
        : asCustomer ? <CustomerPage key={visit.id} visit={visit} visits={visits} trade={trade} company={config.companyName} save={save} showToast={showToast} />
        : <Diary key={trade.id} trade={trade} visits={visits} open={view === "visit" ? visit : undefined} config={config} save={save} showToast={showToast} />}
      {toast}
    </DemoShell>
  );
}

function Trades({ current, choose }: { current?: Trade; choose: (trade: Trade) => void }) {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl leading-tight lg:text-4xl">What work do you do?</h1>
      <p className="mt-2 max-w-2xl text-quiet">The services, prices, reminders and things to carry change with your trade. You can switch at any time.</p>
      {[...new Set(TRADES.map((t) => t.group))].map((group) => (
        <section key={group} aria-label={group} className="mt-7">
          <h2 className="text-lg font-semibold">{group}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {TRADES.filter((t) => t.group === group).map((trade) => (
              <li key={trade.id}>
                <button type="button" aria-pressed={trade === current} onClick={() => choose(trade)} className="card flex h-full w-full flex-col items-start gap-3 p-4 text-left hover:border-brand aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand sm:flex-row sm:items-center">
                  <span className="grid size-12 shrink-0 place-items-center rounded-(--control-radius) bg-brand text-on-brand"><TradeIcon id={trade.id} /></span>
                  <strong className="min-w-0 font-semibold">{trade.name}</strong>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** What the "new visit" form starts with. */
type Draft = Partial<Pick<Visit, "customer" | "phone" | "area" | "service" | "date" | "hour">> & { repeat?: Repeat };
type DiaryProps = { trade: Trade; visits: Visit[]; config: Config; save: (visits: Visit[]) => void; showToast: (text: string) => void };

function Diary({ open, ...props }: DiaryProps & { open?: Visit }) {
  const { trade, visits, config, save, showToast } = props;
  const today = todayInIndia();
  const [date, setDate] = useState(today);
  const [tab, setTab] = useState<"day" | "calls">("day");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [paying, setPaying] = useState<{ visit: Visit; amount: number } | null>(null);
  const calls = wakeUpCalls(visits, today);
  const update = (changed: Visit) => save(visits.map((v) => (v.id === changed.id ? changed : v)));
  const collect = (visit: Visit, amount: number) => setPaying({ visit, amount });

  return (
    <>
      <div className={`mb-4 lg:hidden ${open ? "hidden" : ""}`}>
        <Segmented label="Show" value={tab} onChange={setTab} options={[{ value: "day", label: "My day" }, { value: "calls", label: `Wake-up calls (${calls.length})` }]} />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,30rem)] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_38rem]">
        <div className={`min-w-0 ${open || tab === "calls" ? "max-lg:hidden" : ""}`}>
          <Day {...props} date={date} setDate={setDate} today={today} open={open} add={(more) => setDraft({ date, ...more })} />
        </div>
        <div className={`min-w-0 ${open || tab === "calls" ? "" : "max-lg:hidden"}`}>
          {open ? <VisitPanel key={open.id} {...props} visit={open} today={today} update={update} collect={collect} />
            : <WakeUpCalls calls={calls} company={config.companyName} update={update} collect={collect} rebook={setDraft} showToast={showToast} />}
        </div>
      </div>
      {draft && <NewVisit trade={trade} visits={visits} draft={draft} today={today} close={() => setDraft(null)} add={(next, day) => { save(next); setDate(day); setTab("day"); setDraft(null); window.location.hash = ""; }} showToast={showToast} />}
      {paying && (
        <UpiModal
          name={paying.visit.customer} phone={paying.visit.phone} purpose={paying.visit.service} amount={paying.amount} payee={config.companyName} upiId={config.upiId}
          close={() => setPaying(null)}
          paid={() => { update({ ...paying.visit, paid: paying.visit.paid + paying.amount }); setPaying(null); showToast(`${inr(paying.amount)} marked as paid`); }}
        />
      )}
    </>
  );
}

function Day({ visits, trade, date, setDate, today, open, add }: DiaryProps & { date: string; setDate: (date: string) => void; today: string; open?: Visit; add: (more?: Draft) => void }) {
  const plan = dayPlan(visits, date, today, hourNow());
  const booked = plan.filter((item) => "id" in item);
  const nextId = date === today ? booked.find((v) => !v.done)?.id : undefined;
  return (
    <section aria-labelledby="day">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="day" className="text-3xl leading-tight">{date === today ? "Today" : new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}, {formatDate(date)}</h1>
        <button type="button" className="btn btn-primary" onClick={() => add()}><Plus aria-hidden className="size-4" />New visit</button>
      </div>
      <p className="mt-1 text-quiet">{booked.length === 0 ? "No visits yet" : `${booked.length} ${booked.length === 1 ? "visit" : "visits"}, ${inr(booked.reduce((sum, v) => sum + total(v), 0))} of work`}</p>
      <DayStrip today={today} value={date} onChange={setDate} />
      <label className="mt-2 flex items-center gap-3 text-sm font-semibold">Another day
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="field mt-0! w-auto!" />
      </label>
      {plan.length === 0 ? <div className="mt-4"><EmptyState text={date < today ? "There were no visits on this day." : "The working day is over."} /></div> : (
        <ol className="mt-4">
          {plan.map((item) => "id" in item ? (
            <li key={item.id} className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-3">
              <p className="border-r-3 border-brand pt-4 pr-3 text-right text-sm whitespace-nowrap font-bold">{clock(item.hour)}</p>
              <a href={`#visit/${item.id}`} aria-current={open?.id === item.id || undefined} className={`card my-1.5 flex items-start justify-between gap-3 p-4 hover:border-ink aria-[current]:border-brand aria-[current]:ring-1 aria-[current]:ring-brand ${item.id === nextId ? "border-l-6 border-l-accent" : ""}`}>
                <span className="min-w-0">
                  {item.id === nextId && <span className="block text-sm font-bold text-brand">Next visit</span>}
                  <strong className="block text-lg leading-snug font-bold break-words">{item.customer}</strong>
                  <span className="block">{item.service}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-quiet"><MapPin aria-hidden className="size-4 shrink-0" />{item.area}</span>
                </span>
                <span className="grid shrink-0 justify-items-end gap-2"><strong className="font-bold">{total(item) ? inr(total(item)) : "In plan"}</strong><StatusPill visit={item} today={today} /></span>
              </a>
            </li>
          ) : (
            <li key={`free-${item.from}`} className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-3">
              <p className="border-r-3 border-dotted border-edge pt-4 pr-3 text-right text-sm whitespace-nowrap text-quiet">{clock(item.from)}</p>
              <button type="button" onClick={() => add({ hour: item.from })} className="my-1.5 flex min-h-13 items-center gap-2 rounded-(--radius) px-4 text-left text-quiet hover:bg-ink/5 hover:text-ink">
                <Plus aria-hidden className="size-4 shrink-0" />Free until {clock(item.to)}<span className="sr-only">. Add a {trade.name} visit</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function WakeUpCalls({ calls, company, update, collect, rebook, showToast }: {
  calls: Call[]; company: string; update: (visit: Visit) => void; collect: (visit: Visit, amount: number) => void; rebook: (draft: Draft) => void; showToast: (text: string) => void;
}) {
  const worth = calls.reduce((sum, call) => sum + call.amount, 0);
  return (
    <section aria-labelledby="calls" className="card overflow-hidden">
      <div className="flex items-center gap-4 bg-accent p-4 text-[#2a1523]">
        <AlarmClock aria-hidden className="size-9 shrink-0" />
        <div><h2 id="calls" className="title text-xl">Wake-up calls</h2><p>{calls.length === 0 ? "Nothing needs you now." : `${inr(worth)} waiting for you to act`}</p></div>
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
                    <button type="button" className="btn px-3 text-quiet hover:bg-ink/10" onClick={() => { update({ ...visit, every: 0, planUntil: "" }); showToast(`No more reminders for ${customer}`); }}>Stop reminding</button>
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

function VisitPanel({ visit, visits, trade, config, today, update, collect, save, showToast }: DiaryProps & { visit: Visit; today: string; update: (visit: Visit) => void; collect: (visit: Visit, amount: number) => void }) {
  const [asking, setAsking] = useState<"finish" | "move" | "cancel" | null>(null);
  const carry = trade.services.find((s) => s.name === visit.service)?.carry ?? [];
  const left = balance(visit);
  const advance = visit.done ? 0 : Math.max(0, visit.advance - visit.paid);

  function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const done = finish(visit, String(form.get("extra")).trim(), Number(form.get("amount")));
    update(done);
    setAsking(null);
    showToast(balance(done) > 0 ? `Finished. ${inr(balance(done))} left to collect` : "Finished");
  }

  return (
    <section aria-labelledby="visit" className="lg:sticky lg:top-6">
      <a href="#" className="btn -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" /><span className="lg:hidden">Back to my day</span><span className="max-lg:hidden">Wake-up calls</span></a>
      <div className="card p-4 lg:p-5">
        <div className="flex items-start justify-between gap-3"><h2 id="visit" className="title min-w-0 text-2xl leading-tight break-words">{visit.customer}</h2><StatusPill visit={visit} today={today} /></div>
        <p className="mt-1 text-lg">{visit.service}</p>
        <p className="text-quiet">{formatDate(visit.date)}, {clock(visit.hour)} to {clock(visit.hour + visit.hours)}</p>
        <a className="btn btn-outline mt-3 w-full justify-start" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(visit.area)}`}><MapPin aria-hidden className="size-4 shrink-0" /><span className="min-w-0 break-words">{visit.area}</span><ExternalLink aria-hidden className="ml-auto size-4 shrink-0" /></a>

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
          {!visit.done && visit.date <= today && <button type="button" className="btn btn-primary min-h-12 text-base" onClick={() => setAsking("finish")}><Check aria-hidden className="size-5" />Finish this visit</button>}
          {left > 0 && <button type="button" className={`btn min-h-12 ${visit.done ? "btn-primary" : "btn-outline"}`} onClick={() => collect(visit, advance || left)}><IndianRupee aria-hidden className="size-4" />Collect {inr(advance || left)}{advance > 0 && " advance"}</button>}
          {!visit.done && visit.date >= today && <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(visitMessage(visit, config.companyName), indianMobile(visit.phone))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Send a reminder</a>}
          <a className="btn btn-outline" href={`#customer/${visit.id}`}><ExternalLink aria-hidden className="size-4" />See the customer&apos;s page</a>
          {!visit.done && <div className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-outline" onClick={() => setAsking("move")}>Move</button><button type="button" className="btn text-late hover:bg-late/10" onClick={() => setAsking("cancel")}>Cancel visit</button></div>}
        </div>
      </div>

      {asking === "finish" && (
        <Modal title="Finish this visit" onClose={() => setAsking(null)}>
          <form onSubmit={complete} className="grid gap-4">
            <label className="label">Parts or extra work, if any<input className="field" name="extra" maxLength={80} /></label>
            <label className="label">Price of parts or extra work (₹)<input className="field" name="amount" type="number" inputMode="numeric" min="0" max={MAX_PRICE} defaultValue="0" required /></label>
            <button className="btn btn-primary min-h-12">Finish</button>
          </form>
        </Modal>
      )}
      {asking === "move" && <MoveVisit visit={visit} visits={visits} today={today} close={() => setAsking(null)} move={(date, hour) => { update({ ...visit, date, hour }); setAsking(null); showToast(`Moved to ${formatDate(date)}, ${clock(hour)}`); }} />}
      {asking === "cancel" && (
        <Modal title="Cancel this visit?" onClose={() => setAsking(null)}>
          <p>{visit.customer}, {formatDate(visit.date)} at {clock(visit.hour)}.{visit.paid > 0 && ` They have paid ${inr(visit.paid)}, so agree with them what happens to it.`}{visit.planUntil && " Other visits in the yearly plan stay booked."}</p>
          <button type="button" className="btn mt-4 w-full bg-late text-white" onClick={() => { save(visits.filter((v) => v.id !== visit.id)); window.location.hash = ""; showToast("Visit cancelled"); }}>Cancel the visit</button>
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

function NewVisit({ trade, visits, draft, today, close, add, showToast }: {
  trade: Trade; visits: Visit[]; draft: Draft; today: string; close: () => void; add: (visits: Visit[], date: string) => void; showToast: (text: string) => void;
}) {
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
    showToast(count > 1 ? `${count} visits booked for the year` : "Visit booked");
    add(next, date);
  }

  return (
    <Modal title="New visit" onClose={close}>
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
        <button className="btn btn-primary min-h-12" disabled={hour === undefined}>{hour === undefined ? "Choose a time" : count > 1 ? `Book ${count} visits` : `Book ${clock(hour)}`}</button>
      </form>
    </Modal>
  );
}
