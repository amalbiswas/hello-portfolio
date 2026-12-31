"use client";

import { BellRing, ChevronLeft, ChevronRight, CircleCheck, IndianRupee } from "lucide-react";
import { Nunito } from "next/font/google";
import { useState, type FormEvent } from "react";
import { addDays, formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs } from "@/shared/localStore";
import { DayStrip, DemoShell, EmptyState, Segmented, useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, SERVICES, SLOTS } from "./config";
import { isFree, nextStatus, previousStatus, reminder, sampleVisits, STATUSES, type Status, type Visit } from "./logic";
import { Arch, ArchKey } from "./parts";
import "./theme.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });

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
  Booked: "bg-[#8fdcd6] text-[#0c3b40]",
  Arrived: "bg-[#ffd166] text-[#0c3b40]",
  Completed: "bg-[#0b6e74] text-white",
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
      trade="clinic-desk"
      fonts={nunito.variable}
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
          name={paying.name} phone={paying.phone} purpose={paying.service} amount={paying.fee}
          payee={config.companyName} upiId={config.upiId} close={() => setPayingId(null)}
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
  const [time, setTime] = useState("");
  const day = visits.filter((v) => v.date === date).sort((a, b) => a.time.localeCompare(b.time));
  // Until a tooth is tapped, show whoever is waiting, then whoever comes next.
  const picked = time ? day.find((v) => v.time === time) : day.find((v) => v.status === "Arrived") ?? day.find((v) => v.status === "Booked");
  const go = (days: number) => { setDate(addDays(date, days)); setTime(""); };
  const set = (visit: Visit, status: Status) => {
    update({ ...visit, status });
    showToast(`${visit.name} marked as ${status}`);
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
      <section aria-label="The day at a glance" className="card p-4 sm:p-6 lg:sticky lg:top-6">
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Previous day" className="btn btn-outline px-3" onClick={() => go(-1)}><ChevronLeft aria-hidden className="size-5" /></button>
          <h1 className="text-center text-xl">{date === today && "Today, "}{formatDate(date)}</h1>
          <button type="button" aria-label="Next day" className="btn btn-outline px-3" onClick={() => go(1)}><ChevronRight aria-hidden className="size-5" /></button>
        </div>
        <div className="mx-auto mt-4 max-w-lg">
          <Arch status={(_, t) => day.find((v) => v.time === t)?.status ?? "Free"} value={time || picked?.time} onChange={setTime}>
            <p aria-live="polite" className="grid gap-0.5">
              {picked || time ? (
                <>
                  <span className="text-2xl leading-none font-extrabold sm:text-4xl">{formatTime(picked?.time ?? time)}</span>
                  <strong className="mt-1 leading-tight font-extrabold break-words sm:text-xl">{picked?.name ?? "No booking"}</strong>
                  {picked && <span className="text-sm text-quiet">{picked.service}</span>}
                  {picked && <span className={`pill mt-1 justify-self-center ${TONES[picked.status]}`}>{picked.status}</span>}
                </>
              ) : <span className="text-quiet">No one is waiting</span>}
            </p>
          </Arch>
        </div>
        <div className="mt-4"><ArchKey /></div>
        <dl className="mt-5 grid grid-cols-3 divide-x divide-line border-t border-line pt-4 text-center">
          {[["Booked", day.length], ["Waiting now", day.filter((v) => v.status === "Arrived").length], ["Advances", inr(day.reduce((sum, v) => sum + (v.paid ? v.fee : 0), 0))]].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse px-2">
              <dt className="text-sm text-quiet">{label}</dt>
              <dd className="text-2xl font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {day.length === 0 ? (
        <div><EmptyState text="No visits on this day." action="Book a visit" onAction={book} /></div>
      ) : (
        <ul className="grid gap-3 2xl:grid-cols-2">
          {day.map((visit) => {
            const next = nextStatus(visit.status);
            const back = previousStatus(visit.status);
            return (
              <li key={visit.id} className="card p-4">
                <div className="flex items-start gap-4">
                  <p className="w-20 shrink-0 rounded-2xl bg-canvas py-2 text-center text-sm font-bold">{formatTime(visit.time)}</p>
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
                      <button type="button" className="btn px-3 text-late hover:bg-late/10" onClick={() => set(visit, "No-show")}>No-show</button>
                    </>
                  )}
                  {back && <button type="button" className="btn px-3 text-quiet hover:bg-ink/10" onClick={() => set(visit, back)}>Back to {back}</button>}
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
        <h1 className="text-3xl leading-tight">Booking confirmed</h1>
        <p className="break-words">{booked.name}, your {booked.service} is on {formatDate(booked.date)} at {formatTime(booked.time)}.</p>
        {booked.paid ? <p className="pill mt-2 bg-emerald-100 text-emerald-900">Advance Paid</p>
          : <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => pay(booked.id)}>Pay {inr(booked.fee)} Advance via UPI</button>}
        <button type="button" className="btn btn-outline w-full" onClick={() => { setBookedId(null); setTime(""); setStep(1); }}>Book another visit</button>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex min-h-11 items-center justify-between">
        <p className="text-sm font-semibold text-quiet">Step {step} of 3</p>
        {step > 1 && <button type="button" className="btn px-3 text-brand hover:bg-surface" onClick={() => setStep(step - 1)}><ChevronLeft aria-hidden className="size-4" />Back</button>}
      </div>

      {step === 1 && (
        <>
          <h1 className="text-3xl leading-tight">What do you need?</h1>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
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
          <h1 className="text-3xl leading-tight">Pick a day and time</h1>
          <DayStrip today={today} value={date} onChange={(d) => { setDate(d); setTime(""); }} />
          {Object.entries(SLOTS).map(([part, slots]) => (
            <section key={part} aria-label={part} className="mt-5">
              <h2 className="text-sm font-bold text-quiet">{part}</h2>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {slots.map((slot) => (
                  <button
                    key={slot} type="button" disabled={!isFree(visits, date, slot, today, now)} onClick={() => { setTime(slot); setStep(3); }}
                    className="btn border-edge bg-surface px-1 hover:bg-canvas disabled:border-line disabled:bg-ink/5 disabled:text-quiet disabled:line-through"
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
          <h1 className="text-3xl leading-tight">Confirm your visit</h1>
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
