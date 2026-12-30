"use client";

import { BellRing, ChevronLeft, ChevronRight, CircleCheck, Copy, IndianRupee, MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { encode } from "uqr";
import { addDays, formatDate, inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs } from "@/shared/localStore";
import { DemoShell, EmptyState, Modal, Segmented, useToast } from "@/shared/ui/kit";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, SERVICES, SLOTS } from "./config";
import {
  formatTime, isFree, nextStatus, previousStatus, reminder, sampleVisits, STATUSES, timeInIndia, upiLink, type Status, type Visit,
} from "./logic";

type Config = typeof defaultConfig;

const store = createLocalStore<Visit[]>(
  "clinic-desk-demo",
  parseAs<Visit[]>([{
    id: "number", date: (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v), time: (v) => typeof v === "string" && /^\d\d:\d\d$/.test(v),
    name: "string", phone: "string", service: "string", fee: "number", paid: "boolean", status: (v) => STATUSES.includes(v as Status),
  }]),
  () => sampleVisits(todayInIndia()),
);

const TONES: Record<Status, string> = {
  Booked: "bg-sky-100 text-sky-900",
  Arrived: "bg-indigo-100 text-indigo-900",
  Completed: "bg-emerald-100 text-emerald-900",
  "No-show": "bg-rose-100 text-rose-800",
};

export default function ClinicDesk({ config = defaultConfig }: { config?: Config }) {
  const visits = store.use();
  const [mode, setMode] = useState<"queue" | "book">("queue");
  const [payingId, setPayingId] = useState<number | null>(null);
  const [toast, showToast] = useToast();

  if (!visits) return <p className="p-8">Opening today&apos;s queue…</p>;

  const update = (changed: Visit) => store.set(visits.map((v) => (v.id === changed.id ? changed : v)));
  const paying = visits.find((v) => v.id === payingId);

  return (
    <DemoShell
      brand={config}
      headerColor="#075985"
      tagline="Front desk"
      onSample={() => {
        store.reset();
        showToast("Sample data loaded");
      }}
      controls={
        <Segmented
          label="Whose screen to show" onDark value={mode} onChange={setMode}
          options={[{ value: "queue", label: "Receptionist" }, { value: "book", label: "Patient Booking" }]}
        />
      }
    >
      {mode === "queue"
        ? <Queue visits={visits} clinic={config.companyName} update={update} pay={setPayingId} book={() => setMode("book")} showToast={showToast} />
        : <Booking visits={visits} pay={setPayingId} showToast={showToast} />}
      {paying && (
        <UpiModal
          visit={paying} config={config} close={() => setPayingId(null)}
          paid={() => {
            update({ ...paying, paid: true });
            setPayingId(null);
            showToast(`${inr(paying.fee)} marked as paid`);
          }}
        />
      )}
      {toast}
    </DemoShell>
  );
}

function Queue({ visits, clinic, update, pay, book, showToast }: {
  visits: Visit[];
  clinic: string;
  update: (visit: Visit) => void;
  pay: (id: number) => void;
  book: () => void;
  showToast: (text: string) => void;
}) {
  const today = todayInIndia();
  const [date, setDate] = useState(today);
  const day = visits.filter((v) => v.date === date).sort((a, b) => a.time.localeCompare(b.time));
  const set = (visit: Visit, status: Status) => {
    update({ ...visit, status });
    showToast(`${visit.name} marked as ${status}`);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Previous day" className="btn btn-outline px-3" onClick={() => setDate(addDays(date, -1))}><ChevronLeft aria-hidden className="size-5" /></button>
          <h1 className="text-center text-lg font-extrabold">{date === today && "Today, "}{formatDate(date)}</h1>
          <button type="button" aria-label="Next day" className="btn btn-outline px-3" onClick={() => setDate(addDays(date, 1))}><ChevronRight aria-hidden className="size-5" /></button>
        </div>
        <dl className="mt-4 grid grid-cols-3 divide-x divide-line text-center">
          {[["Booked", day.length], ["Waiting now", day.filter((v) => v.status === "Arrived").length], ["Advances", inr(day.reduce((sum, v) => sum + (v.paid ? v.fee : 0), 0))]].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse px-2">
              <dt className="text-sm text-quiet">{label}</dt>
              <dd className="text-2xl font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {day.length === 0 ? (
        <div className="mt-4"><EmptyState text="No visits on this day." action="Book a visit" onAction={book} /></div>
      ) : (
        <ul className="mt-4 grid gap-3">
          {day.map((visit) => {
            const next = nextStatus(visit.status);
            const back = previousStatus(visit.status);
            return (
              <li key={visit.id} className="card p-4">
                <div className="flex items-start gap-4">
                  <p className="w-20 shrink-0 rounded-lg bg-sky-50 py-2 text-center text-sm font-bold text-sky-900">{formatTime(visit.time)}</p>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold break-words">{visit.name}</h2>
                    <p className="text-sm text-quiet">{visit.service}, {inr(visit.fee)}</p>
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      <span className={`pill ${TONES[visit.status]}`}>{visit.status}</span>
                      <span className={`pill ${visit.paid ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{visit.paid ? "Advance Paid" : `${inr(visit.fee)} Due`}</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {next && <button type="button" className="btn btn-primary max-sm:w-full" onClick={() => set(visit, next)}>Mark {next}</button>}
                  {!visit.paid && visit.status !== "No-show" && (
                    <button type="button" className="btn btn-outline px-3 max-sm:flex-1" onClick={() => pay(visit.id)}><IndianRupee aria-hidden className="size-4" />Collect UPI</button>
                  )}
                  {visit.status === "Booked" && (
                    <>
                      <a
                        className="btn btn-whatsapp px-3 max-sm:flex-1" target="_blank" rel="noreferrer" aria-label={`Send 24h reminder to ${visit.name}`}
                        href={whatsappLink(reminder(visit, clinic), indianMobile(visit.phone))} onClick={() => showToast("WhatsApp message ready")}
                      >
                        <BellRing aria-hidden className="size-4" />Reminder
                      </a>
                      <button type="button" className="btn px-3 text-late hover:bg-rose-50" onClick={() => set(visit, "No-show")}>No-show</button>
                    </>
                  )}
                  {back && <button type="button" className="btn px-3 text-quiet hover:bg-slate-100" onClick={() => set(visit, back)}>Back to {back}</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Booking({ visits, pay, showToast }: { visits: Visit[]; pay: (id: number) => void; showToast: (text: string) => void }) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [step, setStep] = useState(1);
  const [service, setService] = useState(SERVICES[0]);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [bookedId, setBookedId] = useState<number | null>(null);
  const [phoneError, setPhoneError] = useState("");
  const booked = visits.find((v) => v.id === bookedId);

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = indianMobile(String(form.get("phone")));
    if (!phone) return setPhoneError("Enter a 10-digit mobile number.");
    if (!isFree(visits, date, time, todayInIndia(), timeInIndia())) {
      showToast("That time was just taken. Please pick another.");
      setTime("");
      return setStep(2);
    }
    const id = Math.max(0, ...visits.map((v) => v.id)) + 1;
    store.set([...visits, { id, date, time, phone, name: String(form.get("name")).trim(), service: service.name, fee: service.fee, paid: false, status: "Booked" }]);
    setBookedId(id);
  }

  if (booked)
    return (
      <div className="card mx-auto grid max-w-md justify-items-center gap-2 p-6 text-center">
        <CircleCheck aria-hidden className="size-14 text-emerald-600" />
        <h1 className="text-2xl font-extrabold tracking-tight">Booking confirmed</h1>
        <p className="break-words">{booked.name}, your {booked.service} is on {formatDate(booked.date)} at {formatTime(booked.time)}.</p>
        {booked.paid ? <p className="pill mt-2 bg-emerald-100 text-emerald-900">Advance Paid</p>
          : <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => pay(booked.id)}>Pay {inr(booked.fee)} Advance via UPI</button>}
        <button type="button" className="btn btn-outline w-full" onClick={() => { setBookedId(null); setTime(""); setStep(1); }}>Book another visit</button>
      </div>
    );

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex min-h-11 items-center justify-between">
        <p className="text-sm font-semibold text-quiet">Step {step} of 3</p>
        {step > 1 && <button type="button" className="btn px-3 text-brand hover:bg-sky-50" onClick={() => setStep(step - 1)}><ChevronLeft aria-hidden className="size-4" />Back</button>}
      </div>

      {step === 1 && (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">What do you need?</h1>
          <ul className="mt-4 grid gap-3">
            {SERVICES.map((s) => (
              <li key={s.name}>
                <button type="button" className="card flex w-full items-center justify-between gap-4 p-4 text-left hover:border-brand" onClick={() => { setService(s); setStep(2); }}>
                  <span><strong className="block font-bold">{s.name}</strong><span className="text-sm text-quiet">{s.minutes} mins</span></span>
                  <span className="text-lg font-extrabold">{inr(s.fee)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === 2 && (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">Pick a day and time</h1>
          <div role="group" aria-label="Day" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1">
            {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => (
              <button
                key={d} type="button" aria-pressed={date === d} aria-label={formatDate(d)} onClick={() => { setDate(d); setTime(""); }}
                className="card grid min-w-16 shrink-0 justify-items-center px-3 py-2 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
              >
                <span className="text-sm">{new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</span>
                <span className="font-extrabold">{formatDate(d).slice(0, 5)}</span>
              </button>
            ))}
          </div>
          {Object.entries(SLOTS).map(([part, slots]) => (
            <section key={part} aria-label={part} className="mt-5">
              <h2 className="text-sm font-bold text-quiet">{part}</h2>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot} type="button" disabled={!isFree(visits, date, slot, today, now)} onClick={() => { setTime(slot); setStep(3); }}
                    className="btn border-sky-300 bg-white px-1 text-sky-900 hover:bg-sky-50 disabled:border-line disabled:bg-slate-100 disabled:text-slate-500 disabled:line-through"
                  >
                    {formatTime(slot)}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {step === 3 && (
        <form onSubmit={confirm} className="grid gap-4">
          <h1 className="text-2xl font-extrabold tracking-tight">Confirm your visit</h1>
          <p className="card p-4"><strong className="block font-bold">{service.name}, {inr(service.fee)}</strong><span className="text-quiet">{formatDate(date)} at {formatTime(time)}</span></p>
          <label className="label">
            Name (use a made-up name)
            <input className="field" name="name" required maxLength={60} pattern=".*\S.*" title="Please fill this in" />
          </label>
          <label className="label">
            WhatsApp number (use a made-up number)
            <input className="field" name="phone" type="tel" inputMode="tel" required maxLength={16} aria-invalid={!!phoneError} onChange={() => setPhoneError("")} />
            {phoneError && <span role="alert" className="mt-1 block font-medium text-late">{phoneError}</span>}
          </label>
          <button className="btn btn-primary">Confirm booking</button>
        </form>
      )}
    </div>
  );
}

function QrCode({ text }: { text: string }) {
  const { data, size } = encode(text, { border: 2 });
  const path = data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return <svg role="img" aria-label="UPI QR code" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="mx-auto w-52 rounded-lg border border-line bg-white"><path d={path} fill="#0f172a" /></svg>;
}

function UpiModal({ visit, config, close, paid }: {
  visit: Visit;
  config: Config;
  close: () => void;
  paid: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = upiLink(config.upiId, config.companyName, visit.fee);
  const message = `Hello ${visit.name}, please pay ${inr(visit.fee)} to ${config.companyName} for your ${visit.service}.\nUPI ID: ${config.upiId}\n${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(config.upiId);
      setCopied(true);
    } catch {
      // The button shows the UPI ID, so it can still be read out or typed.
    }
  }

  return (
    <Modal title={`Collect ${inr(visit.fee)}`} onClose={close}>
      <QrCode text={link} />
      <p className="mt-2 text-center text-sm text-quiet">Demo code only. It can&apos;t take a real payment.</p>
      <button type="button" className="btn btn-outline mt-3 w-full" onClick={copy}><Copy aria-hidden className="size-4" /><span aria-live="polite">{copied ? "UPI ID copied" : config.upiId}</span></button>
      <a className="btn btn-whatsapp mt-2 w-full" target="_blank" rel="noreferrer" href={whatsappLink(message, indianMobile(visit.phone))}><MessageCircle aria-hidden className="size-4" />Share UPI Link on WhatsApp</a>
      <button type="button" className="btn btn-primary mt-2 w-full" onClick={paid}>Mark as paid</button>
    </Modal>
  );
}
