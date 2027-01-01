"use client";

import { CalendarPlus, Check, CircleCheck, IndianRupee } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { addDays, formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { QrCode } from "@/shared/ui/UpiModal";
import { indianMobile } from "@/shared/whatsapp";
import { SERVICES, SLOTS } from "./config";
import { calendarFile, isFree, token, type Visit } from "./logic";
import { Tooth } from "./parts";

type Add = (visit: Omit<Visit, "id">) => number;
const named = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

/** The patient's own screen: treatment, day, time and name on one page. */
export function Booking({ visits, clinic, add, pay, showToast }: { visits: Visit[]; clinic: string; add: Add; pay: (id: number) => void; showToast: (text: string) => void }) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [service, setService] = useState(SERVICES[0]);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [bookedId, setBookedId] = useState<number | null>(null);
  const booked = visits.find((v) => v.id === bookedId);

  if (booked) return <Ticket visit={booked} clinic={clinic} pay={() => pay(booked.id)} again={() => { setBookedId(null); setTime(""); }} />;

  const free = Object.entries(SLOTS).map(([part, slots]) => ({ part, slots: slots.filter((slot) => isFree(visits, date, slot, today, now)) })).filter((p) => p.slots.length);
  return (
    <div className="card mx-auto max-w-5xl p-4 shadow-sm max-lg:-mx-4 max-lg:-mt-4 max-lg:rounded-none max-lg:border-0 lg:p-8">
      <h1 className="text-2xl leading-tight lg:text-3xl">Book your visit</h1>
      <p className="text-quiet">{clinic}</p>
      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <div className="grid content-start gap-6">
          <section aria-labelledby="what">
            <h2 id="what" className="font-bold">Treatment</h2>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {SERVICES.map((s) => (
                <button key={s.name} type="button" aria-pressed={service === s} onClick={() => setService(s)} className="group relative rounded-(--radius) border border-line p-3 text-left leading-tight hover:border-edge aria-pressed:border-brand aria-pressed:bg-[#dcf4ee] aria-pressed:ring-1 aria-pressed:ring-brand">
                  <Tooth service={s.name} className="size-11 text-brand" />
                  <strong className="mt-2 block font-bold">{s.name}</strong>
                  <span className="text-quiet">{inr(s.fee)}</span>
                  <span aria-hidden className="absolute top-3 right-3 hidden size-6 place-items-center rounded-full bg-brand text-white group-aria-pressed:grid"><Check className="size-4" strokeWidth={3} /></span>
                </button>
              ))}
            </div>
          </section>
          <section aria-labelledby="day">
            <h2 id="day" className="flex justify-between font-bold">Day<span className="text-quiet">{named(date, { month: "long", year: "numeric" })}</span></h2>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => (
                <button key={d} type="button" aria-pressed={d === date} aria-label={named(d, { weekday: "long", day: "numeric", month: "long" })} onClick={() => { setDate(d); setTime(""); }} className="grid min-h-16 min-w-0 content-center justify-items-center rounded-(--control-radius) border border-transparent hover:border-edge aria-pressed:border-brand aria-pressed:bg-[#dcf4ee]">
                  <span className="text-sm text-quiet">{named(d, { weekday: "short" })}</span><strong className="text-lg leading-tight font-extrabold">{Number(d.slice(8))}</strong>
                </button>
              ))}
            </div>
          </section>
          <section aria-labelledby="time">
            <h2 id="time" className="font-bold">Free times</h2>
            {free.map(({ part, slots }) => (
              <div key={part} role="group" aria-label={part} className="mt-2"><p className="text-sm text-quiet">{part}</p>
                <div className="mt-1 flex flex-wrap gap-2">{slots.map((slot) => <button key={slot} type="button" aria-pressed={slot === time} onClick={() => setTime(slot)} className="min-h-11 rounded-full border border-edge px-4 font-semibold hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white">{formatTime(slot)}</button>)}</div>
              </div>
            ))}
            {!free.length && <p className="mt-2 text-quiet">No free times on this day. Please pick another.</p>}
          </section>
        </div>
        <section aria-labelledby="who">
          <h2 id="who" className="font-bold">Your details</h2>
          <VisitForm
            visits={visits} date={date} time={time} button={time ? "Book this visit" : "Pick a time first"}
            onBook={(visit) => { setBookedId(add(visit)); window.scrollTo(0, 0); }}
            onTaken={() => { showToast("That time was just taken. Please pick another."); setTime(""); }}
            summary={<div className="flex items-center justify-between gap-3 rounded-(--control-radius) border border-line bg-canvas p-4"><p className="leading-tight"><strong className="block font-bold">Consultation advance</strong><span className="text-sm text-quiet">{time ? `${formatDate(date)} at ${formatTime(time)}` : "Pay by UPI after booking"}</span></p><strong className="text-xl font-extrabold">{inr(service.fee)}</strong></div>}
          >
            <input type="hidden" name="service" value={service.name} />
          </VisitForm>
        </section>
      </div>
    </div>
  );
}

/** What the patient shows at reception. */
function Ticket({ visit, clinic, pay, again }: { visit: Visit; clinic: string; pay: () => void; again: () => void }) {
  const facts = [["Patient", visit.name], ["Treatment", visit.service], ["Date", `${named(visit.date, { weekday: "long" })}, ${formatDate(visit.date)}`], ["Time", formatTime(visit.time)], ["Clinic", clinic]];
  return (
    <div className="mx-auto max-w-md">
      <CircleCheck aria-hidden className="mx-auto size-20 fill-brand text-white" strokeWidth={1.5} />
      <h1 className="mt-1 text-center text-2xl">Booking confirmed</h1>
      <div className="mt-4 rounded-(--radius) bg-surface p-5 shadow-md shadow-teal-950/10">
        <p className="display border-b-2 border-dashed border-line pb-4 text-center text-3xl text-brand">Token {token(visit.time)}</p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">{facts.map(([name, value]) => [<dt key={name} className="text-quiet">{name}</dt>, <dd key={`${name}-value`} className="text-right font-bold break-words">{value}</dd>])}</dl>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-(--radius) bg-surface p-4 shadow-md shadow-teal-950/10">
        <IndianRupee aria-hidden className="size-9 shrink-0 rounded-full bg-[#dcf4ee] p-2 text-brand" />
        <p className="flex-1 leading-tight font-bold">{visit.paid ? `${inr(visit.fee)} advance paid` : `${inr(visit.fee)} advance to pay`}</p>
        {!visit.paid && <button type="button" className="btn btn-primary" onClick={pay}>Pay by UPI</button>}
      </div>
      <div className="mt-3 flex items-center gap-4 rounded-(--radius) bg-surface p-4 shadow-md shadow-teal-950/10 *:[svg]:m-0 *:[svg]:w-28 *:[svg]:shrink-0">
        <QrCode text={`${clinic}, token ${token(visit.time)}, ${formatDate(visit.date)}`} label="QR code with your token" />
        <p className="font-semibold">Show this at reception when you arrive.</p>
      </div>
      <a className="btn btn-outline mt-4 min-h-12 w-full border-brand text-brand" download="clinic-visit.ics" href={calendarFile(visit, clinic)}><CalendarPlus aria-hidden className="size-5" />Add to calendar</a>
      <button type="button" className="btn mt-2 w-full text-quiet hover:bg-ink/10" onClick={again}>Book another visit</button>
    </div>
  );
}

/** Name and number for one visit. Reception and the patient both use it. */
export function VisitForm({ visits, date, time, button, onBook, onTaken, summary, children }: {
  visits: Visit[];
  date: string;
  /** Nothing can be booked while this is empty. */
  time: string;
  button: string;
  onBook: (visit: Omit<Visit, "id">) => void;
  /** The time went to someone else while the form was open. */
  onTaken: () => void;
  /** Shown just above the button. */
  summary?: ReactNode;
  /** Must hold a field called "service". */
  children: ReactNode;
}) {
  const [phoneError, setPhoneError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = indianMobile(String(form.get("phone")));
    if (!phone) return setPhoneError("Enter a 10-digit mobile number.");
    if (!isFree(visits, date, time, todayInIndia(), timeInIndia())) return onTaken();
    const service = SERVICES.find((s) => s.name === form.get("service")) ?? SERVICES[0];
    onBook({ date, time, phone, name: String(form.get("name")).trim(), service: service.name, fee: service.fee, paid: false, status: "Booked" });
  }

  return (
    <form onSubmit={submit} className="mt-2 grid gap-4">
      {children}
      <label className="label">
        Name (use a made-up name)
        <input className="field" name="name" required maxLength={60} pattern=".*\S.*" title="Please fill this in" autoComplete="off" />
      </label>
      <label className="label">
        WhatsApp number (use a made-up number)
        <input className="field" name="phone" type="tel" inputMode="tel" required maxLength={16} autoComplete="off" aria-invalid={!!phoneError} onChange={() => setPhoneError("")} />
        {phoneError && <span role="alert" className="mt-1 block font-medium text-late">{phoneError}</span>}
      </label>
      {summary}
      <button className="btn btn-primary min-h-12 text-base" disabled={!time}>{button}</button>
    </form>
  );
}
