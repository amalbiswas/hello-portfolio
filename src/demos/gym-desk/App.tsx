"use client";

import { BellRing, CalendarCheck, ChevronRight, Dumbbell, IndianRupee, LayoutDashboard, Minus, Pencil, Plus, ReceiptText, Trash2, UserPlus } from "lucide-react";
import { Archivo } from "next/font/google";
import { useState, type FormEvent } from "react";
import { formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { AppShell, type Tab } from "@/shared/ui/AppShell";
import { DayStrip, EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { QrCode, UpiModal } from "@/shared/ui/UpiModal";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, MAX_PLACES, PLANS, REMIND_DAYS, TIMES, type Plan } from "./config";
import {
  book, bookedAt, daysLeft, dues, feeReminder, freeTrainers, isPast, nextId, planDays, sampleGym, settle, slotProblem, standing, unsettle, visitReminder,
  type Booking, type Gym, type Member, type Slot, type Trainer,
} from "./logic";
import { Ring } from "./parts";
import "./theme.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", preload: false });

type Config = typeof defaultConfig;

const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v: unknown) => TIMES.includes(v as string);

const store = createLocalStore<Gym>(
  "gym-desk-demo",
  parseAs<Gym>({
    members: [{ id: "number", name: "string", phone: "string", plan: (v) => typeof v === "string" && Object.hasOwn(PLANS, v), paidUntil: isDate }],
    trainers: [{ id: "number", name: "string", skill: "string", years: "number", fee: "number", times: [isTime] }],
    slots: [{ time: isTime, places: "number", open: "boolean" }],
    bookings: [{ id: "number", memberId: "number", date: isDate, time: isTime, trainerId: (v) => v === null || typeof v === "number", fee: "number", paid: "boolean" }],
    payments: [{ id: "number", memberId: "number", date: isDate, amount: "number", purpose: "string" }],
  }),
  () => sampleGym(todayInIndia()),
);

const TABS: Tab[] = [
  { hash: "", label: "Gym", icon: LayoutDashboard },
  { hash: "#slots", label: "Slots", icon: CalendarCheck },
  { hash: "#trainers", label: "Trainers", icon: Dumbbell },
  { hash: "#payments", label: "Payments", icon: ReceiptText },
];

type Shared = { gym: Gym; config: Config; showToast: (text: string, undo?: () => void) => void; pay: (memberId: number) => void };

export default function GymDesk({ config = defaultConfig }: { config?: Config }) {
  const gym = store.use();
  const hash = useHash();
  const [memberId, setMemberId] = useState(2);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [toast, showToast] = useToast();

  if (!gym) return <p className="p-8">Opening the gym…</p>;

  const today = todayInIndia();
  const paying = gym.members.find((m) => m.id === payingId);
  const owed = paying && dues(gym, paying, today);
  const shared = { gym, config, showToast, pay: setPayingId };

  const member = hash === "#member";

  return (
    <AppShell
      name="MemberEncore" brand={config} trade="gym-desk" fonts={archivo.variable}
      tabs={member ? [] : TABS}
      other={member ? { label: "Gym", hash: "" } : { label: "Member", hash: "#member" }}
      onSample={() => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {member ? <MemberScreen {...shared} member={gym.members.find((m) => m.id === memberId) ?? gym.members[0]} choose={setMemberId} />
        : hash === "#slots" ? <Slots {...shared} />
        : hash === "#trainers" ? <Trainers {...shared} />
        : hash === "#payments" ? <Payments {...shared} />
        : <Dashboard {...shared} />}
      {paying && owed && owed.total > 0 && (
        <UpiModal
          name={paying.name} phone={paying.phone} purpose={owed.purpose} amount={owed.total}
          payee={config.companyName} upiId={config.upiId} close={() => setPayingId(null)}
          paid={() => {
            store.set(settle(gym, paying.id, today));
            setPayingId(null);
            showToast(`${inr(owed.total)} marked as paid`, () => store.update((now) => unsettle(now, gym, paying.id)));
          }}
        />
      )}
      {toast}
    </AppShell>
  );
}

function Heading({ title, text, action, onAction }: { title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex min-h-11 items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl leading-tight lg:text-3xl">{title}</h1>
        {text && <p className="mt-0.5 text-quiet">{text}</p>}
      </div>
      {action && <button type="button" className="btn btn-outline shrink-0 px-3" onClick={onAction}><Plus aria-hidden className="size-4" />{action}</button>}
    </div>
  );
}

function Dashboard({ gym, config, showToast, pay }: Shared) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [openId, setOpenId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const members = gym.members.toSorted((a, b) => a.paidUntil.localeCompare(b.paidUntil));
  const overdue = members.filter((m) => standing(m, today) === "Overdue");
  const soon = members.filter((m) => standing(m, today) === "Due soon").length;
  const slots = gym.slots.filter((s) => s.open && !isPast(today, s.time, today, now)).slice(0, 3);
  const open = members.find((m) => m.id === openId);
  const owed = open && dues(gym, open, today);

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = indianMobile(String(form.get("phone")));
    if (!phone) return setPhoneError("Enter a 10-digit mobile number.");
    const name = String(form.get("name")).trim();
    store.set({ ...gym, members: [...gym.members, { id: nextId(gym.members), name, phone, plan: form.get("plan") as Plan, paidUntil: today }] });
    setAdding(false);
    showToast(`${name} added. The first fee is due today.`);
  }

  const remind = (member: Member, className: string) => (
    <a
      className={`btn btn-primary px-3 ${className}`} target="_blank" rel="noreferrer" aria-label={`Remind ${member.name} on WhatsApp`}
      href={whatsappLink(feeReminder(gym, member, config.companyName, today), member.phone)} onClick={() => showToast("WhatsApp message ready")}
    >
      <BellRing aria-hidden className="size-4" />Remind
    </a>
  );

  const month = gym.payments.filter((p) => p.date >= `${today.slice(0, 7)}-01`).reduce((sum, p) => sum + p.amount, 0);
  const ending = members.filter((m) => standing(m, today) !== "Paid");
  const figures = [
    ["Active members", members.length - overdue.length], ["Received this month", inr(month)],
    ["Booked today", gym.bookings.filter((b) => b.date === today).length], ["Still to collect", inr(members.reduce((sum, m) => sum + dues(gym, m, today).total, 0))],
  ];
  const tile = "grid min-h-22 w-full content-center justify-items-center gap-2 rounded-(--radius) border border-line bg-surface p-2 text-center text-sm leading-tight font-semibold hover:border-brand";

  return (
    <>
      <h1 className="sr-only">Gym today</h1>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {figures.map(([name, value]) => <div key={name} className="card p-3.5 lg:p-5"><dt className="text-sm text-quiet lg:text-base">{name}</dt><dd className="display text-2xl leading-tight text-brand lg:text-4xl">{value}</dd></div>)}
      </dl>
      <div className="mt-6 grid items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          <h2 className="title text-xl">{ending.length ? "Plans ending" : "No plan is ending soon"}</h2>
          <p className="text-quiet">{overdue.length} already over, {soon} within {REMIND_DAYS} days</p>
          <ul className="mt-3 grid gap-3 xl:grid-cols-2">
            {ending.map((member) => {
              const days = daysLeft(member, today);
              return (
                <li key={member.id} className="card flex items-center gap-3 pr-3.5">
                  <button type="button" className="min-w-0 flex-1 rounded-(--radius) p-3.5 text-left leading-snug hover:underline" onClick={() => setOpenId(member.id)}>
                    <strong className="block text-lg font-bold break-words">{member.name}</strong>
                    <span className="block text-quiet">{member.plan}, {inr(dues(gym, member, today).total)}</span>
                    <span className={`block font-semibold ${days < 0 ? "text-late" : "text-warn"}`}>{days < 0 ? `Ran out ${-days} ${days === -1 ? "day" : "days"} ago` : days ? `${days} ${days === 1 ? "day" : "days"} left` : "Ends today"}</span>
                  </button>
                  {remind(member, "")}
                </li>
              );
            })}
          </ul>
          <h2 className="title mt-6 text-xl">Everyone else</h2>
          {members.length === 0 ? <div className="mt-3"><EmptyState text="No members yet." /></div> : (
            <ul className="card mt-3 divide-y divide-line">
              {members.filter((m) => !ending.includes(m)).map((member) => (
                <li key={member.id}>
                  <button type="button" className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left leading-tight hover:bg-ink/5" onClick={() => setOpenId(member.id)}>
                    <strong className="min-w-0 flex-1 font-bold break-words">{member.name}<span className="block text-sm font-normal text-quiet">{member.plan}</span></strong>
                    <span className="text-quiet">{daysLeft(member, today)} days left</span><ChevronRight aria-hidden className="size-5 shrink-0 text-quiet" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid gap-6 max-lg:order-first">
          <section aria-label="Quick actions" className="grid grid-cols-3 gap-3">
            <button type="button" className={tile} onClick={() => { setPhoneError(""); setAdding(true); }}><UserPlus aria-hidden className="size-7 text-brand" />Add member</button>
            <a href="#slots" className={tile}><CalendarCheck aria-hidden className="size-7 text-brand" />Open slots</a>
            <a href="#trainers" className={tile}><Dumbbell aria-hidden className="size-7 text-brand" />Trainer day</a>
          </section>
          {slots.length > 0 && (
            <section aria-labelledby="next" className="max-lg:hidden">
              <h2 id="next" className="title text-xl">Next slots today</h2>
              <ul className="mt-3 grid gap-3">
                {slots.map((slot) => {
                  const taken = bookedAt(gym, today, slot.time).length;
                  return <li key={slot.time} className="card flex items-center gap-4 p-4"><Ring taken={taken} places={slot.places} /><p className="leading-tight"><strong className="block font-bold">{formatTime(slot.time)}</strong><span className="text-sm text-quiet">{taken >= slot.places ? "Full" : `${slot.places - taken} of ${slot.places} places left`}</span></p></li>;
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
      {open && owed && (
        <Modal key={open.id} title={open.name} onClose={() => setOpenId(null)}>
          <p>{open.plan} plan, {inr(PLANS[open.plan].fee)}</p>
          <p className="text-quiet">{open.paidUntil < today ? "Ran out on" : "Runs until"} {formatDate(open.paidUntil)}</p>
          {owed.total > 0 ? (
            <>
              <p className="mt-2"><strong className="font-bold">{inr(owed.total)}</strong> for {owed.purpose}</p>
              <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => { setOpenId(null); pay(open.id); }}><IndianRupee aria-hidden className="size-4" />Collect {inr(owed.total)}</button>
              {remind(open, "mt-2 w-full")}
            </>
          ) : <p className="mt-2 font-semibold">Nothing to pay now.</p>}
        </Modal>
      )}
      {adding && (
        <Modal title="Add member" onClose={() => setAdding(false)}>
          <form onSubmit={add} className="grid gap-4">
            <Text name="name" label="Name (use a made-up name)" />
            <label className="label">
              WhatsApp number (use a made-up number)
              <input className="field" name="phone" type="tel" inputMode="tel" required maxLength={16} aria-invalid={!!phoneError} onChange={() => setPhoneError("")} />
              {phoneError && <span role="alert" className="mt-1 block font-medium text-late">{phoneError}</span>}
            </label>
            <label className="label">
              Plan
              <select className="field" name="plan">
                {Object.entries(PLANS).map(([name, plan]) => <option key={name} value={name}>{name}, {inr(plan.fee)}</option>)}
              </select>
            </label>
            <button className="btn btn-primary">Save member</button>
          </form>
        </Modal>
      )}
    </>
  );
}

function Text({ name, label, value }: { name: string; label: string; value?: string }) {
  return (
    <label className="label">
      {label}
      <input className="field" name={name} defaultValue={value} required maxLength={60} pattern=".*\S.*" title="Please fill this in" />
    </label>
  );
}

function Slots({ gym, config, showToast }: Shared) {
  const today = todayInIndia();
  const [date, setDate] = useState(today);
  const change = (slot: Slot, part: Partial<Slot>) => store.set({ ...gym, slots: gym.slots.map((s) => (s.time === slot.time ? { ...s, ...part } : s)) });

  return (
    <>
      <Heading title="Slots" text="Open the hours you want and set how many people can come. Changes apply to every day." />
      <DayStrip today={today} value={date} onChange={setDate} />
      <ul className="mt-4 grid items-start gap-2 xl:grid-cols-2">
        {gym.slots.map((slot) => {
          const booked = bookedAt(gym, date, slot.time);
          return (
            <li key={slot.time} className={`card border-l-6 p-4 ${!slot.open ? "border-l-edge" : booked.length >= slot.places ? "border-l-late" : "border-l-brand"}`}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <Ring taken={booked.length} places={slot.open ? slot.places : 0} />
                <div className="min-w-32 flex-1">
                  <h2 className={`font-bold ${slot.open ? "" : "text-quiet line-through"}`}>{formatTime(slot.time)}</h2>
                  <p className="text-sm text-quiet">{slot.open ? `${booked.length} of ${slot.places} booked` : booked.length ? `Closed, ${booked.length} already booked` : "Closed"}</p>
                </div>
                <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
                  {slot.open && (
                    <div className="flex items-center">
                      <button type="button" aria-label={`One place fewer at ${formatTime(slot.time)}`} className="btn btn-outline w-11 px-0" disabled={slot.places <= 1} onClick={() => change(slot, { places: slot.places - 1 })}><Minus aria-hidden className="size-4" /></button>
                      <span aria-live="polite" className="w-10 text-center font-bold"><span className="sr-only">Places: </span>{slot.places}</span>
                      <button type="button" aria-label={`One place more at ${formatTime(slot.time)}`} className="btn btn-outline w-11 px-0" disabled={slot.places >= MAX_PLACES} onClick={() => change(slot, { places: slot.places + 1 })}><Plus aria-hidden className="size-4" /></button>
                    </div>
                  )}
                  <button
                    type="button" role="switch" aria-checked={slot.open} aria-label={`${formatTime(slot.time)} open for booking`}
                    className="group flex min-h-11 items-center gap-2 px-1 text-sm font-semibold"
                    onClick={() => {
                      change(slot, { open: !slot.open });
                      showToast(slot.open ? `${formatTime(slot.time)} closed to new bookings` : `${formatTime(slot.time)} is open`);
                    }}
                  >
                    <span className="flex h-7 w-12 rounded-full bg-edge p-1 group-aria-checked:justify-end group-aria-checked:bg-brand"><span className="size-5 rounded-full bg-canvas" /></span>
                    <span className="w-12 text-left">{slot.open ? "Open" : "Closed"}</span>
                  </button>
                </div>
              </div>
              {booked.length > 0 && (
                <ul className="mt-3 grid gap-1 border-t border-line pt-2">
                  {booked.map((b) => <Visitor key={b.id} booking={b} gym={gym} gymName={config.companyName} showToast={showToast} />)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function trainerName(gym: Gym, booking: Booking): string {
  return booking.trainerId === null ? "" : gym.trainers.find((t) => t.id === booking.trainerId)?.name ?? "a former trainer";
}

function Visitor({ booking, gym, gymName, showToast }: { booking: Booking; gym: Gym; gymName: string; showToast: (text: string) => void }) {
  const member = gym.members.find((m) => m.id === booking.memberId);
  if (!member) return null;
  const trainer = trainerName(gym, booking);
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="min-w-0 break-words"><strong className="font-semibold">{member.name}</strong>{trainer && ` with ${trainer}`}</span>
      {!isPast(booking.date, booking.time, todayInIndia(), timeInIndia()) && (
        <a
          className="btn px-3 text-good hover:bg-ink/10" target="_blank" rel="noreferrer" aria-label={`Send visit reminder to ${member.name}`}
          href={whatsappLink(visitReminder(member, booking, trainer, gymName), member.phone)} onClick={() => showToast("WhatsApp message ready")}
        >
          <BellRing aria-hidden className="size-4" />Remind
        </a>
      )}
    </li>
  );
}

function Trainers({ gym, showToast }: Shared) {
  const [editing, setEditing] = useState<Trainer | "new" | null>(null);
  const [timesError, setTimesError] = useState("");
  const now = timeInIndia();
  const today = todayInIndia();
  const current = editing === "new" ? undefined : editing;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const times = form.getAll("times").map(String);
    if (times.length === 0) return setTimesError("Pick at least one time.");
    const trainer: Trainer = {
      id: current?.id ?? nextId([...gym.trainers, ...gym.bookings.map((b) => ({ id: b.trainerId ?? 0 }))]),
      name: String(form.get("name")).trim(), skill: String(form.get("skill")).trim(), years: Number(form.get("years")), fee: Number(form.get("fee")), times,
    };
    store.set({ ...gym, trainers: current ? gym.trainers.map((t) => (t.id === trainer.id ? trainer : t)) : [...gym.trainers, trainer] });
    setEditing(null);
    showToast(`${trainer.name} saved`);
  }

  function remove(trainer: Trainer) {
    const coming = gym.bookings.filter((b) => b.trainerId === trainer.id && !isPast(b.date, b.time, today, now)).length;
    if (coming) return showToast(`${trainer.name} still has ${coming} ${coming === 1 ? "booking" : "bookings"} to come.`);
    store.set({ ...gym, trainers: gym.trainers.filter((t) => t.id !== trainer.id) });
    showToast(`${trainer.name} removed`, () => store.update((now) => ({ ...now, trainers: [...now.trainers, trainer] })));
  }

  const [date, setDate] = useState(today);
  const open = (who: Trainer | "new") => { setTimesError(""); setEditing(who); };

  return (
    <>
      <Heading title="Trainers" action="Add trainer" onAction={() => open("new")} />
      <DayStrip today={today} value={date} onChange={setDate} />
      {gym.trainers.length === 0 ? <div className="mt-4"><EmptyState text="No trainers yet." action="Add trainer" onAction={() => open("new")} /></div> : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 items-start">
          {gym.trainers.map((trainer) => (
            <li key={trainer.id} className="card flex flex-col overflow-hidden">
              <div className="flex">
                <span aria-hidden className="display m-4 mr-0 grid size-16 shrink-0 place-items-center rounded-full bg-brand text-2xl text-on-brand">{trainer.name[0]}</span>
                <div className="min-w-0 p-4">
                  <h2 className="font-bold break-words">{trainer.name}</h2>
                  <p className="text-sm text-quiet">{trainer.skill}, {trainer.years} {trainer.years === 1 ? "year" : "years"}</p>
                  <p className="mt-1 font-bold">{trainer.fee ? `${inr(trainer.fee)} a session` : "Free sessions"}</p>
                </div>
              </div>
              <ul className="grid gap-2 px-4 pb-4">
                {trainer.times.toSorted().map((time) => {
                  const taken = bookedAt(gym, date, time).find((b) => b.trainerId === trainer.id);
                  const over = isPast(date, time, today, now);
                  const shut = !gym.slots.find((s) => s.time === time)?.open;
                  return (
                    <li key={time} className={`rounded-(--control-radius) border-l-4 bg-ink/6 px-3 py-2 leading-tight ${taken ? "border-late" : over || shut ? "border-edge" : "border-brand"}`}>
                      <strong className="font-bold">{formatTime(time)}</strong>
                      <span className={`block text-sm ${taken ? "text-late" : over || shut ? "text-quiet" : "text-good"}`}>{taken ? `Booked by ${gym.members.find((m) => m.id === taken.memberId)?.name ?? "a former member"}` : over ? "Over" : shut ? "Gym closed" : "Free"}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-auto flex gap-2 px-4 pb-4">
                <button type="button" aria-label={`Edit ${trainer.name}`} className="btn btn-outline flex-1" onClick={() => open(trainer)}><Pencil aria-hidden className="size-4" />Edit profile</button>
                <button type="button" aria-label={`Remove ${trainer.name}`} className="btn w-11 px-0 text-late hover:bg-late/10" onClick={() => remove(trainer)}><Trash2 aria-hidden className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Modal title={current ? "Edit trainer" : "Add trainer"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="grid gap-4">
            <Text name="name" label="Name (use a made-up name)" value={current?.name} />
            <Text name="skill" label="Speciality" value={current?.skill} />
            <div className="grid grid-cols-2 gap-3">
              <label className="label">Years of experience<input className="field" name="years" type="number" inputMode="numeric" min="0" max="60" required defaultValue={current?.years} /></label>
              <label className="label">Fee per session (₹)<input className="field" name="fee" type="number" inputMode="numeric" min="0" max="100000" required defaultValue={current?.fee} /></label>
            </div>
            <fieldset>
              <legend className="label">Available at</legend>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {TIMES.map((time) => (
                  <label key={time} className="grid min-h-11 cursor-pointer place-items-center rounded-(--control-radius) border border-edge text-sm font-semibold has-checked:border-brand has-checked:bg-brand has-checked:text-on-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                    <input type="checkbox" className="sr-only" name="times" value={time} defaultChecked={current?.times.includes(time)} onChange={() => setTimesError("")} />
                    {formatTime(time)}
                  </label>
                ))}
              </div>
              {timesError && <p role="alert" className="mt-1 text-sm font-medium text-late">{timesError}</p>}
            </fieldset>
            <button className="btn btn-primary">Save trainer</button>
          </form>
        </Modal>
      )}
    </>
  );
}

function Payments({ gym }: Shared) {
  const today = todayInIndia();
  const sum = (from: string) => gym.payments.filter((p) => p.date >= from).reduce((total, p) => total + p.amount, 0);
  const owed = gym.members.reduce((total, m) => total + dues(gym, m, today).total, 0);
  return (
    <>
      <Heading title={`${inr(sum(today))} received today`} text={`${inr(sum(`${today.slice(0, 7)}-01`))} this month. ${inr(owed)} still to collect.`} />
      {gym.payments.length === 0 ? <div className="mt-4"><EmptyState text="No payments yet." /></div> : (
        <ul className="card mt-4 divide-y divide-line">
          {gym.payments.toReversed().map((payment) => (
            <li key={payment.id} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="font-bold break-words">{gym.members.find((m) => m.id === payment.memberId)?.name}</p>
                <p className="text-sm text-quiet">{formatDate(payment.date)}, {payment.purpose}</p>
              </div>
              <p className="font-extrabold">{inr(payment.amount)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function MemberScreen({ gym, config, member, choose, pay, showToast }: Shared & { member?: Member; choose: (id: number) => void }) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [trainerId, setTrainerId] = useState<number | null>(null);

  if (!member) return <EmptyState text="No members yet." action="Load Sample Data" onAction={store.reset} />;

  const days = daysLeft(member, today);
  const { all, used } = planDays(member, today);
  const { total, purpose } = dues(gym, member, today);
  const mine = gym.bookings
    .filter((b) => b.memberId === member.id && !isPast(b.date, b.time, today, now))
    .toSorted((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const trainers = time ? freeTrainers(gym, date, time) : [];
  const pick = (slot: string) => { setTime(slot); setTrainerId(null); };

  function confirm() {
    const changed = book(gym, { memberId: member!.id, date, time, trainerId }, todayInIndia(), timeInIndia());
    if (changed) store.set(changed);
    showToast(changed ? `Booked for ${formatDate(date)} at ${formatTime(time)}` : "That was just taken. Please pick again.");
    pick("");
  }

  return (
    <div className="mx-auto grid max-w-xl grid-cols-1 items-start gap-x-10 lg:max-w-none lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div>
      <label className="label">
        See the app as
        <select className="field" value={member.id} onChange={(e) => { choose(Number(e.target.value)); pick(""); }}>
          {gym.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>

      <section aria-label="Gym pass" className="pass mt-4 rounded-2xl p-5 text-center">
        <h1 className="text-xl break-words">{member.name}</h1>
        <p className="display mt-2 text-4xl leading-none text-brand">{days < 0 ? "Plan is over" : `${days} ${days === 1 ? "day" : "days"} left`}</p>
        <div role="img" aria-label={`${used} of ${all} days used`} className="mt-4 h-3 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${days < 0 ? "bg-late" : "bg-brand"}`} style={{ width: `${(used / all) * 100}%` }} /></div>
        <p className="mt-1.5 text-sm text-quiet">{used} of {all} days used</p>
        <div className="mx-auto mt-4 w-fit rounded-xl border-4 border-brand bg-white p-1 *:[svg]:w-36 *:[svg]:border-0"><QrCode text={`${config.companyName}, member ${member.id}`} label="QR code to show at the front desk" /></div>
        <p className="mt-2 text-sm text-quiet">Show this at the front desk</p>
        <p className="mt-4 border-t border-edge/60 pt-3 text-lg font-bold text-brand">{member.plan} plan</p>
        <p className="text-sm text-quiet">{days < 0 ? "Ran out on" : "Runs until"} {formatDate(member.paidUntil)}</p>
      </section>
      {total > 0 && <><button type="button" className="btn btn-primary mt-4 min-h-13 w-full text-lg font-bold" onClick={() => pay(member.id)}>Pay {inr(total)} by UPI</button><p className="mt-1.5 text-center text-sm text-quiet">For {purpose}</p></>}

      {mine.length > 0 && (
        <section aria-labelledby="mine" className="mt-6">
          <h2 id="mine" className="text-lg font-bold">Your bookings</h2>
          <ul className="card mt-2 divide-y divide-line">
            {mine.map((b) => (
              <li key={b.id} className="flex items-center gap-3 p-4">
                <CalendarCheck aria-hidden className="size-6 shrink-0" />
                <p className="min-w-0 flex-1"><strong className="block font-bold">{formatDate(b.date)}, {formatTime(b.time)}</strong>{b.trainerId !== null && <span className="text-sm text-quiet">With {trainerName(gym, b)}, {b.fee === 0 ? "free" : `${inr(b.fee)} ${b.paid ? "paid" : "due"}`}</span>}</p>
                {b.paid && b.fee > 0 ? <span className="max-w-28 text-right text-sm text-quiet">Ask the gym to cancel</span> : (
                  <button
                    type="button" className="btn px-3 text-late hover:bg-late/10" aria-label={`Cancel ${formatDate(b.date)}, ${formatTime(b.time)}`}
                    onClick={() => { store.set({ ...gym, bookings: gym.bookings.filter((other) => other.id !== b.id) }); showToast("Booking cancelled", () => store.update((now) => ({ ...now, bookings: [...now.bookings, b] }))); }}
                  >
                    Cancel
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      </div>
      <section aria-labelledby="book" className="max-lg:mt-6">
        <h2 id="book" className="text-xl font-bold">Book a slot</h2>
        <DayStrip today={today} value={date} onChange={(d) => { setDate(d); pick(""); }} />
        <div role="group" aria-label="Time" className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-5">
          {gym.slots.map((slot) => {
            const problem = slotProblem(gym, member.id, date, slot.time, today, now);
            const left = slot.places - bookedAt(gym, date, slot.time).length;
            return (
              <button
                key={slot.time} type="button" disabled={!!problem} aria-pressed={time === slot.time} onClick={() => pick(slot.time)}
                className="min-h-14 rounded-(--control-radius) border border-edge bg-surface px-3 py-2 text-left hover:border-ink disabled:border-line disabled:bg-ink/5 disabled:text-quiet aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand"
              >
                <strong className="block font-bold">{formatTime(slot.time)}</strong>
                <span className="text-sm">{problem || `${left} ${left === 1 ? "place" : "places"} left`}</span>
              </button>
            );
          })}
        </div>

        {time && (
          <div className="card mt-4 p-4">
            <h3 className="font-bold">Train with someone at {formatTime(time)}?</h3>
            <div className="mt-3 grid gap-2">
              {[null, ...trainers].map((trainer) => (
                <button
                  key={trainer?.id ?? 0} type="button" aria-pressed={trainerId === (trainer?.id ?? null)} onClick={() => setTrainerId(trainer?.id ?? null)}
                  className="flex min-h-14 items-center gap-3 overflow-hidden rounded-(--control-radius) border border-edge pr-3 text-left hover:border-ink aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand"
                >
                  {trainer ? <span aria-hidden className="display grid size-14 shrink-0 place-items-center rounded-full bg-brand text-xl text-on-brand">{trainer.name[0]}</span> : null}
                  <span className={`min-w-0 flex-1 ${trainer ? "" : "pl-3"}`}>
                    <strong className="block font-bold break-words">{trainer?.name ?? "No, I'll train on my own"}</strong>
                    {trainer && <span className="text-sm text-quiet">{trainer.skill}</span>}
                  </span>
                  {trainer && <span className="font-bold">{trainer.fee ? inr(trainer.fee) : "Free"}</span>}
                </button>
              ))}
            </div>
            {trainers.length === 0 && <p className="mt-2 text-sm text-quiet">No trainer is free at this time.</p>}
            <button type="button" className="btn btn-primary mt-4 w-full" onClick={confirm}>Book {formatTime(time)}</button>
          </div>
        )}
      </section>
    </div>
  );
}
