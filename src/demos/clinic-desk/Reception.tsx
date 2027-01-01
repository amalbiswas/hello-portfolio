"use client";

import { ArrowRight, BellRing, Check, ChevronLeft, ChevronRight, IndianRupee, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { addDays, formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { Modal } from "@/shared/ui/kit";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { VisitForm } from "./Booking";
import { SERVICES, SLOTS } from "./config";
import { callIn, isFree, previousStatus, reminder, slotState, token, type Status, type Visit } from "./logic";
import { DaySheet, StatusChip } from "./parts";

type Save = (changed: Visit[], message: string) => void;

const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
const dayName = (iso: string, today: string) => (iso === today ? "Today" : iso === addDays(today, 1) ? "Tomorrow" : iso === addDays(today, -1) ? "Yesterday" : weekday(iso));

export function Reception({ visits, clinic, tab, save, remind, add, pay, showToast }: {
  visits: Visit[];
  clinic: string;
  /** "#times", "#reminders", or anything else for the queue */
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
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl">{left ? `${left} ${left === 1 ? "patient" : "patients"} to remind` : tomorrow.length ? "Everyone has a reminder" : "No one to remind"}</h1>
        <p className="text-quiet">For tomorrow, {weekday(addDays(today, 1))}</p>
        {tomorrow.length > 0 && (
          <ul className="mt-4 grid gap-2">
            {tomorrow.map((visit) => (
              <Row key={visit.id} visit={visit} open={() => setOpenId(visit.id)}><Remind visit={visit} clinic={clinic} done={() => remind(visit)} className="" /></Row>
            ))}
          </ul>
        )}
        {missed.length > 0 && <Group title="Didn't come today">{missed.map(row)}</Group>}
        {sheets}
      </div>
    );
  }

  const days = (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Previous day" className="btn btn-outline px-3" onClick={() => setDate(addDays(date, -1))}><ChevronLeft aria-hidden className="size-5" /></button>
      <p className="flex-1 text-center leading-tight"><strong className="block text-lg font-extrabold">{dayName(date, today)}</strong><span className="text-sm text-quiet">{formatDate(date)}</span></p>
      <button type="button" aria-label="Next day" className="btn btn-outline px-3" onClick={() => setDate(addDays(date, 1))}><ChevronRight aria-hidden className="size-5" /></button>
    </div>
  );
  const figures = [["Expected", later.length], ["Waiting", waiting.length], ["Done", having("Completed").length]];

  return (
    <div className="grid items-start gap-5 lg:-mt-7 lg:-ml-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
      <aside aria-label="Queue status" className="lg:sticky lg:top-14 lg:min-h-[calc(100dvh-3.5rem)] lg:border-r lg:border-line lg:bg-surface lg:p-6">
        {days}
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center lg:grid-cols-1 lg:gap-0 lg:text-left">
          {figures.map(([name, number]) => <div key={name} className="rounded-(--control-radius) bg-surface py-2 max-lg:flex max-lg:flex-col-reverse lg:flex lg:items-center lg:justify-between lg:rounded-none lg:border-b lg:border-line lg:py-3"><dt className="text-quiet">{name}</dt><dd className="text-2xl leading-tight font-extrabold">{number}</dd></div>)}
        </dl>
        {received > 0 && <p className="mt-4 rounded-(--control-radius) bg-[#dcf4ee] p-3 max-lg:hidden"><strong className="block text-xl font-extrabold">{inr(received)}</strong>received for this day&apos;s visits</p>}
      </aside>

      <div className="min-w-0 lg:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl lg:text-3xl">{tab === "#times" ? "Times" : "Queue"}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {free && <button type="button" className="btn btn-outline" onClick={() => setBookTime(free)}><Plus aria-hidden className="size-4" />Book {formatTime(free)}</button>}
            {tab !== "#times" && main && <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base lg:-mt-3 lg:min-h-11" onClick={main.act}><ArrowRight aria-hidden className="size-5 shrink-0" />{main.text}</button></MainAction>}
          </div>
        </div>
        {tab === "#times" ? <div className="card mt-4 p-4 lg:p-6"><DaySheet state={(time) => slotState(visits, date, time, today, now)} onPick={(time, visit) => (visit ? setOpenId(visit.id) : setBookTime(time))} /></div> : (
          <>
            {date === today && <Group title="With the dentist">{inside.length ? inside.map(row) : <li className="rounded-(--radius) border-2 border-dashed border-edge p-4 text-quiet">No one is with the dentist</li>}</Group>}
            {waiting.length > 0 && <Group title={`Waiting, ${waiting.length}`}>{waiting.map((visit, i) => <Row key={visit.id} visit={visit} next={!i} open={() => setOpenId(visit.id)} />)}</Group>}
            {later.length > 0 && (
              <Group title={date === today ? "Expected later" : "Booked"}>
                {later.map((visit) => <Row key={visit.id} visit={visit} open={() => setOpenId(visit.id)}>{date === today && <button type="button" className="btn btn-outline px-3" aria-label={`Check in ${visit.name}`} onClick={() => arrive(visit)}>Check in</button>}</Row>)}
              </Group>
            )}
            {unpaid.length > 0 && <Group title="Finished, still to pay">{unpaid.map((visit) => <Row key={visit.id} visit={visit} open={() => setOpenId(visit.id)}><button type="button" className="btn btn-outline px-3" aria-label={`Collect ${inr(visit.fee)} from ${visit.name}`} onClick={() => pay(visit.id)}>Collect</button></Row>)}</Group>}
            {closed.length > 0 && <Group title="Finished and missed">{closed.map(row)}</Group>}
            {!day.length && <p className="mt-6 text-center text-quiet">No visits on this day.</p>}
          </>
        )}
      </div>
      {sheets}
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className="font-bold text-quiet">{title}</h2>
      <ul className="mt-2 grid gap-2">{children}</ul>
    </section>
  );
}

/** One line of the queue: token, patient, time, treatment and where they are now. */
function Row({ visit, next = false, open, children }: { visit: Visit; next?: boolean; open: () => void; children?: ReactNode }) {
  return (
    <li className={`flex items-center gap-2 rounded-(--radius) border pr-3 ${next ? "border-brand bg-[#dcf4ee]" : "border-line bg-surface"}`}>
      <button type="button" onClick={open} className="grid min-h-16 min-w-0 flex-1 grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-(--radius) py-2.5 pl-4 text-left leading-tight hover:underline lg:grid-cols-[4rem_1.2fr_6rem_1.3fr_1fr_9.5rem]">
        <strong className="font-extrabold whitespace-nowrap text-brand">{token(visit.time)}</strong>
        <strong className="min-w-0 font-bold break-words">{visit.name}<span className="block text-sm font-normal text-quiet lg:hidden">{formatTime(visit.time)}, {visit.service}</span></strong>
        <span className="whitespace-nowrap max-lg:hidden">{formatTime(visit.time)}</span>
        <span className="max-lg:hidden">{visit.service}</span>
        <span className="max-lg:hidden">{visit.status !== "No-show" && <Money visit={visit} />}</span>
        <span className={`justify-self-end ${children ? "max-lg:hidden" : ""}`}><StatusChip status={visit.status} /></span>
      </button>
      {children}
    </li>
  );
}

function Money({ visit }: { visit: Visit }) {
  return visit.paid
    ? <span className="flex items-center gap-1 text-sm font-bold text-good"><Check aria-hidden className="size-4" />Paid</span>
    : <span className="block text-sm font-bold text-warn">{inr(visit.fee)} due</span>;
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
