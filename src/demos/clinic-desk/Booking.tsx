"use client";

import { ChevronLeft, CircleCheck } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { DayStrip } from "@/shared/ui/kit";
import { indianMobile } from "@/shared/whatsapp";
import { SERVICES, SLOTS } from "./config";
import { isFree, type Visit } from "./logic";

type Add = (visit: Omit<Visit, "id">) => number;

/** The patient's own screen: treatment, then time, then name. */
export function Booking({ visits, add, pay, showToast }: { visits: Visit[]; add: Add; pay: (id: number) => void; showToast: (text: string) => void }) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [step, setStep] = useState(1);
  const [service, setService] = useState(SERVICES[0]);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [bookedId, setBookedId] = useState<number | null>(null);
  const booked = visits.find((v) => v.id === bookedId);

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
        <>
          <h1 className="text-3xl leading-tight">Confirm your visit</h1>
          <VisitForm
            visits={visits} date={date} time={time} button="Confirm booking"
            onBook={(visit) => setBookedId(add(visit))}
            onTaken={() => { showToast("That time was just taken. Please pick another."); setTime(""); setStep(2); }}
          >
            <p className="card p-4"><strong className="block font-bold">{service.name}, {inr(service.fee)}</strong><span className="text-quiet">{formatDate(date)} at {formatTime(time)}</span></p>
            <input type="hidden" name="service" value={service.name} />
          </VisitForm>
        </>
      )}
    </div>
  );
}

/** Name and number for one visit. Reception and the patient both use it. */
export function VisitForm({ visits, date, time, button, onBook, onTaken, children }: {
  visits: Visit[];
  date: string;
  time: string;
  button: string;
  onBook: (visit: Omit<Visit, "id">) => void;
  /** The time went to someone else while the form was open. */
  onTaken: () => void;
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
    <form onSubmit={submit} className="mt-4 grid gap-4">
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
      <button className="btn btn-primary min-h-12">{button}</button>
    </form>
  );
}
