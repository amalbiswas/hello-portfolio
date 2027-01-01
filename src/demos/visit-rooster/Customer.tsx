"use client";

import { CalendarCheck2 } from "lucide-react";
import { useState } from "react";
import { formatDate, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { DayStrip } from "@/shared/ui/kit";
import { MainAction } from "@/shared/ui/AppShell";
import type { Save } from "./App";
import { forEvents, type Trade } from "./config";
import { balance, book, clock, freeHours, inOrder, sameCustomer, total, type Visit } from "./logic";
import { HourPicker } from "./parts";

/** What the customer sees: the next visit, past work, and booking the next one. */
export function CustomerPage({ visit, visits, trade, company, save, showToast }: {
  visit: Visit; visits: Visit[]; trade: Trade; company: string; save: Save; showToast: (text: string) => void;
}) {
  const today = todayInIndia();
  const word = forEvents(trade) ? "booking" : "visit";
  const now = Number(timeInIndia().slice(0, 2));
  const mine = visits.filter((v) => sameCustomer(v, visit)).toSorted(inOrder);
  const coming = mine.filter((v) => !v.done && v.date >= today);
  const past = mine.filter((v) => v.done).reverse();
  const [choosing, setChoosing] = useState(false);
  const [service, setService] = useState(trade.services.find((s) => s.name === visit.service) ?? trade.services[0]);
  const [date, setDate] = useState(today);
  const [picked, setPicked] = useState<number>();
  const hours = freeHours(visits, date, service.hours, today, now);
  const hour = picked !== undefined && hours.includes(picked) ? picked : undefined;

  function confirm() {
    if (hour === undefined) return;
    const { customer, phone, area } = visit;
    const next = book(visits, { customer, phone, area, date, hour, service, price: service.price, repeat: service.every ? "remind" : "once" }, trade, todayInIndia(), Number(timeInIndia().slice(0, 2)));
    if (!next) return showToast("That time was just taken. Please pick another.");
    save(next, `Booked for ${formatDate(date)}, ${clock(hour)}`);
    setChoosing(false);
    setPicked(undefined);
    window.scrollTo(0, 0);
  }

  return (
    <div data-blush className="mx-auto max-w-lg">
      <h1 className="text-2xl leading-tight break-words lg:text-3xl">Hello {visit.customer}</h1>
      <p className="mt-0.5 text-quiet">Your {word}s with {company}</p>

      {coming.length > 0 && (
        <section aria-label={`Next ${word}`} className="mt-4 rounded-(--radius) bg-brand p-5 text-white">
          <p className="flex items-center gap-2 font-semibold text-white/85"><CalendarCheck2 aria-hidden className="size-5" />Your next {word}</p>
          <p className="display mt-2 text-3xl leading-tight">{formatDate(coming[0].date)}, {clock(coming[0].hour)}</p>
          <p className="mt-1">{coming[0].service} at {coming[0].area}</p>
          <p className="mt-3 border-t border-white/25 pt-3 font-semibold">
            {total(coming[0]) === 0 ? "Part of your yearly plan" : balance(coming[0]) > 0 ? `${inr(balance(coming[0]))} to pay` : "Fully paid"}
            {coming[0].advance > coming[0].paid && `, with ${inr(coming[0].advance - coming[0].paid)} as advance`}
          </p>
          {coming.length > 1 && <p className="mt-1">{coming.length - 1} more {coming.length === 2 ? word : `${word}s`} booked after this</p>}
        </section>
      )}

      {choosing ? (
        <section aria-labelledby="book" className="mt-6">
          <h2 id="book" className="title text-xl">Choose a service and time</h2>
          <div role="group" aria-label="Service" className="mt-3 grid gap-2">
            {trade.services.map((s) => (
              <button key={s.name} type="button" aria-pressed={s === service} onClick={() => setService(s)} className="card flex min-h-13 items-center justify-between gap-4 px-4 py-2 text-left hover:border-ink aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand">
                <strong className="font-semibold">{s.name}</strong><span>{inr(s.price)}</span>
              </button>
            ))}
          </div>
          <DayStrip today={today} value={date} onChange={setDate} />
          <HourPicker label="Time" hours={hours.map((h) => ({ hour: h, text: clock(h) }))} value={hour} onChange={setPicked} />
          <button type="button" className="btn btn-outline mt-4 w-full" onClick={() => setChoosing(false)}>Not now</button>
          <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={hour === undefined} onClick={confirm}>{hour === undefined ? "Choose a time" : `Book ${formatDate(date)}, ${clock(hour)}`}</button></MainAction>
        </section>
      ) : <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setChoosing(true)}>{coming.length ? `Book another ${word}` : `Book a ${word}`}</button></MainAction>}

      <section aria-labelledby="past" className="mt-6">
        <h2 id="past" className="title text-xl">Past work</h2>
        {past.length === 0 ? <p className="mt-2 text-quiet">Finished visits will be listed here.</p> : (
          <ul className="card mt-3 divide-y divide-line">
            {past.map((v) => (
              <li key={v.id} className="flex items-start justify-between gap-4 p-4">
                <span className="min-w-0"><strong className="block font-semibold">{v.service}</strong><span className="text-quiet">{formatDate(v.date)}</span>{v.extra && <span className="block break-words text-quiet">Added: {v.extra}, {inr(v.extraPrice)}</span>}</span>
                <span className="shrink-0 text-right"><strong className="block font-semibold">{total(v) ? inr(total(v)) : "In your plan"}</strong>{balance(v) > 0 && <span className="text-late">{inr(balance(v))} left to pay</span>}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
