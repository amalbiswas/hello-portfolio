"use client";

import { ArrowRight, BellRing, Check, ChevronLeft, ChevronRight, IndianRupee, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { addDays, formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { Modal } from "@/shared/ui/kit";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { VisitForm } from "./Booking";
import { SERVICES, SLOTS } from "./config";
import { callIn, isFree, previousStatus, reminder, slotState, type Status, type Visit } from "./logic";
import { DaySheet } from "./parts";

type Save = (changed: Visit[], message: string) => void;

const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
const dayName = (iso: string, today: string) => (iso === today ? "Today" : iso === addDays(today, 1) ? "Tomorrow" : iso === addDays(today, -1) ? "Yesterday" : weekday(iso));

export function Reception({ visits, clinic, tab, save, remind, add, pay, showToast }: {
  visits: Visit[];
  clinic: string;
  /** "#queue", "#times" or "#reminders" */
  tab: string;
  save: Save;
  remind: (visit: Visit) => void;
  add: (visit: Omit<Visit, "id">) => number;
  pay: (id: number) => void;
  showToast: (text: string) => void;
}) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [date, setDate] = useState(today);
  const [openId, setOpenId] = useState<number | null>(null);
  const [bookTime, setBookTime] = useState("");
  const day = visits.filter((v) => v.date === date).sort((a, b) => a.time.localeCompare(b.time));
  const having = (...statuses: Status[]) => day.filter((v) => statuses.includes(v.status));
  const open = visits.find((v) => v.id === openId);

  const inside = having("With dentist");
  const waiting = having("Arrived");
  const later = having("Booked");
  const unpaid = having("Completed").filter((v) => !v.paid);
  const closed = [...having("Completed").filter((v) => v.paid), ...having("No-show")];
  const free = Object.values(SLOTS).flat().find((time) => isFree(visits, date, time, today, now));
  const received = day.reduce((sum, v) => sum + (v.paid ? v.fee : 0), 0);

  const send = (visit?: Visit) => save(callIn(day, visit), visit ? `${visit.name} is with the dentist` : `${inside[0].name} is done`);
  const arrive = (visit: Visit) => save([{ ...visit, status: "Arrived" }], `${visit.name} is waiting`);
  const row = (visit: Visit) => <Row key={visit.id} visit={visit} open={() => setOpenId(visit.id)} />;

  const main = date !== today ? null
    : inside.length ? { text: `${inside[0].name} is done${waiting.length ? `, call ${waiting[0].name}` : ""}`, act: () => send(waiting[0]) }
    : waiting.length ? { text: `Call ${waiting[0].name}`, act: () => send(waiting[0]) }
    : later.length ? { text: `${later[0].name} has arrived`, act: () => arrive(later[0]) }
    : null;

  const sheets = (
    <>
      {open && (
        <Modal key={open.id} title={open.name} onClose={() => setOpenId(null)}>
          <Details
            visit={open} inside={inside[0]} today={today} clinic={clinic}
            save={(changed, message) => { save(changed, message); setOpenId(null); }}
            callNow={() => { send(open); setOpenId(null); }}
            pay={() => { setOpenId(null); pay(open.id); }} remind={() => remind(open)}
          />
        </Modal>
      )}
      {bookTime && (
        <Modal title={`${dayName(date, today)}, ${formatTime(bookTime)}`} onClose={() => setBookTime("")}>
          <VisitForm
            visits={visits} date={date} time={bookTime} button="Book this time"
            onBook={(visit) => { add(visit); setBookTime(""); showToast(`${visit.name} booked for ${formatTime(visit.time)}`); }}
            onTaken={() => { setBookTime(""); showToast("That time has gone. Please pick another."); }}
          >
            <label className="label">
              Treatment
              <select className="field" name="service">{SERVICES.map((s) => <option key={s.name} value={s.name}>{s.name}, {inr(s.fee)}</option>)}</select>
            </label>
          </VisitForm>
        </Modal>
      )}
    </>
  );

  if (tab === "#reminders") {
    const tomorrow = visits.filter((v) => v.date === addDays(today, 1) && v.status === "Booked").sort((a, b) => a.time.localeCompare(b.time));
    const left = tomorrow.filter((v) => !v.reminded).length;
    const missed = visits.filter((v) => v.date === today && v.status === "No-show");
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl">{left ? `${left} ${left === 1 ? "patient" : "patients"} to remind` : tomorrow.length ? "Everyone has a reminder" : "No one to remind"}</h1>
        <p className="text-quiet">For tomorrow, {weekday(addDays(today, 1))}</p>
        {tomorrow.length > 0 && (
          <ul className="mt-4 grid gap-2">
            {tomorrow.map((visit) => (
              <li key={visit.id} className="card flex items-center">
                <Summary visit={visit} open={() => setOpenId(visit.id)} />
                <Remind visit={visit} clinic={clinic} done={() => remind(visit)} className="mr-3" />
              </li>
            ))}
          </ul>
        )}
        {missed.length > 0 && <Group title="Didn't come today">{missed.map(row)}</Group>}
        {sheets}
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto mb-4 flex max-w-xl items-center gap-2">
        <button type="button" aria-label="Previous day" className="btn btn-outline px-3" onClick={() => setDate(addDays(date, -1))}><ChevronLeft aria-hidden className="size-5" /></button>
        <div className="flex-1 text-center leading-tight">
          <h1 className="text-xl">{dayName(date, today)}</h1>
          <p className="text-sm text-quiet">{weekday(date)}, {formatDate(date)}</p>
        </div>
        <button type="button" aria-label="Next day" className="btn btn-outline px-3" onClick={() => setDate(addDays(date, 1))}><ChevronRight aria-hidden className="size-5" /></button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section aria-label="Queue" className={tab === "#times" ? "max-lg:hidden" : ""}>
          {inside.map((visit) => (
            <button key={visit.id} type="button" onClick={() => setOpenId(visit.id)} className="block w-full rounded-(--radius) bg-brand p-4 text-left text-on-brand hover:brightness-95">
              <span className="block font-semibold">With the dentist now</span>
              <span className="display block text-3xl leading-tight break-words">{visit.name}</span>
              <span className="block">{visit.service}, {formatTime(visit.time)}</span>
              <span className="mt-2 flex items-center gap-1.5 font-bold">
                {visit.paid ? <Check aria-hidden className="size-4" /> : <IndianRupee aria-hidden className="size-4" />}{visit.paid ? "Paid" : `${inr(visit.fee)} due`}
              </span>
            </button>
          ))}
          {date === today && !inside.length && <p className="rounded-(--radius) border-2 border-dashed border-edge p-4 font-semibold text-quiet">No one is with the dentist</p>}

          {main && <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base lg:bg-ink lg:text-white" onClick={main.act}><ArrowRight aria-hidden className="size-5 shrink-0" />{main.text}</button></MainAction>}

          {waiting.length > 0 && <Group title={`Waiting, ${waiting.length}`}>{waiting.map(row)}</Group>}
          {unpaid.length > 0 && (
            <Group title="Finished, still to pay">
              {unpaid.map((visit) => (
                <Row key={visit.id} visit={visit} open={() => setOpenId(visit.id)}>
                  <button type="button" className="btn btn-outline mr-3 px-3" aria-label={`Collect ${inr(visit.fee)} from ${visit.name}`} onClick={() => pay(visit.id)}>Collect</button>
                </Row>
              ))}
            </Group>
          )}
          {later.length > 0 && (
            <Group title={date === today ? "Later today" : "Booked"}>
              {later.map((visit) => (
                <Row key={visit.id} visit={visit} open={() => setOpenId(visit.id)}>
                  {date === today && <button type="button" className="btn btn-outline mr-3 px-3" aria-label={`Arrived: ${visit.name}`} onClick={() => arrive(visit)}>Arrived</button>}
                </Row>
              ))}
            </Group>
          )}
          {!day.length && <p className="mt-6 text-center text-quiet">No visits on this day.</p>}
          {free && (
            <button type="button" className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-(--radius) border border-dashed border-edge px-4 text-left hover:border-ink" onClick={() => setBookTime(free)}>
              <Plus aria-hidden className="size-5 text-brand" /><span className="flex-1">Next free time, <strong>{formatTime(free)}</strong></span><span className="font-bold text-brand underline underline-offset-4">Book</span>
            </button>
          )}
          {closed.length > 0 && (
            <details className="mt-3">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-quiet underline underline-offset-4">Finished and missed, {closed.length}</summary>
              <ul className="mt-1 grid gap-2">{closed.map(row)}</ul>
            </details>
          )}
          {received > 0 && <p className="mt-3 text-quiet">{inr(received)} received for this day&apos;s visits.</p>}
        </section>

        <section aria-label="Times" className={tab === "#times" ? "" : "max-lg:hidden"}>
          <DaySheet
            state={(time) => slotState(visits, date, time, today, now)}
            onPick={(time, visit) => (visit ? setOpenId(visit.id) : setBookTime(time))}
          />
        </section>
      </div>
      {sheets}
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className="font-bold">{title}</h2>
      <ul className="mt-2 grid gap-2">{children}</ul>
    </section>
  );
}

/** Everything about a visit in one tappable strip. */
function Summary({ visit, open }: { visit: Visit; open: () => void }) {
  return (
    <button type="button" onClick={open} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-(--radius) px-3 py-2 text-left hover:bg-canvas">
      <span className="w-19 shrink-0 font-extrabold whitespace-nowrap">{formatTime(visit.time)}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <strong className="block font-bold break-words">{visit.name}</strong>
        <span className="block text-sm text-quiet">{visit.service}</span>
        {visit.status === "No-show" ? <span className="block text-sm font-bold text-late">Didn&apos;t come</span> : <Money visit={visit} />}
      </span>
    </button>
  );
}

function Row({ visit, open, children }: { visit: Visit; open: () => void; children?: ReactNode }) {
  return <li className="card flex items-center"><Summary visit={visit} open={open} />{children || <ChevronRight aria-hidden className="mr-3 size-5 shrink-0 text-quiet" />}</li>;
}

function Money({ visit }: { visit: Visit }) {
  return visit.paid
    ? <span className="flex items-center gap-1 text-sm font-bold text-emerald-800"><Check aria-hidden className="size-4" />Paid</span>
    : <span className="block text-sm font-bold text-amber-800">{inr(visit.fee)} due</span>;
}

function Remind({ visit, clinic, done, className }: { visit: Visit; clinic: string; done: () => void; className: string }) {
  return (
    <a
      className={`btn px-3 ${visit.reminded ? "btn-outline" : "btn-whatsapp"} ${className}`} target="_blank" rel="noreferrer" aria-label={`Remind ${visit.name}${visit.reminded ? " again" : ""} on WhatsApp`}
      href={whatsappLink(reminder(visit, clinic), indianMobile(visit.phone))} onClick={done}
    >
      <BellRing aria-hidden className="size-4" />{visit.reminded ? "Again" : "Remind"}
    </a>
  );
}

/** One patient, with every step that makes sense now. */
function Details({ visit, inside, today, clinic, save, callNow, pay, remind }: {
  visit: Visit;
  /** Who is with the dentist on the day being shown. */
  inside?: Visit;
  today: string;
  clinic: string;
  save: Save;
  callNow: () => void;
  pay: () => void;
  remind: () => void;
}) {
  const back = previousStatus(visit.status);
  const set = (status: Status, message: string) => save([{ ...visit, status }], message);
  return (
    <>
      <p className="font-semibold">{visit.service}</p>
      <p className="text-quiet">{formatDate(visit.date)} at {formatTime(visit.time)}</p>
      <Money visit={visit} />
      <div className="mt-4 grid gap-2">
        {visit.status === "Booked" && visit.date <= today && <button type="button" className="btn btn-primary" onClick={() => set("Arrived", `${visit.name} is waiting`)}>Has arrived</button>}
        {visit.status === "Arrived" && <button type="button" className="btn btn-primary" onClick={callNow}>{inside ? `${inside.name} is done, call ${visit.name}` : "Call in now"}</button>}
        {visit.status === "With dentist" && <button type="button" className="btn btn-primary" onClick={() => set("Completed", `${visit.name} is done`)}>Visit is done</button>}
        {!visit.paid && visit.status !== "No-show" && <button type="button" className="btn btn-outline" onClick={pay}><IndianRupee aria-hidden className="size-4" />Collect {inr(visit.fee)} by UPI</button>}
        {visit.status === "Booked" && visit.date >= today && <Remind visit={visit} clinic={clinic} done={remind} className="" />}
        {visit.status === "Booked" && visit.date <= today && <button type="button" className="btn border-late text-late hover:bg-late/10" onClick={() => set("No-show", `${visit.name} marked as not come`)}>Didn&apos;t come</button>}
        {back && <button type="button" className="btn text-quiet hover:bg-ink/10" onClick={() => set(back, `${visit.name} moved back`)}>Move back to {back === "Booked" ? "booked" : "waiting"}</button>}
      </div>
    </>
  );
}
