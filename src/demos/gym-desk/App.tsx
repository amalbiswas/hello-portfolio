"use client";

import { BellRing, CalendarCheck, IndianRupee, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Archivo } from "next/font/google";
import { useState, type CSSProperties, type FormEvent } from "react";
import { formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs } from "@/shared/localStore";
import { DayStrip, DemoShell, EmptyState, Modal, Segmented, useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, MAX_PLACES, PLANS, TIMES, type Plan } from "./config";
import {
  book, bookedAt, dues, feeReminder, freeTrainers, isPast, nextId, sampleGym, settle, slotProblem, standing, visitReminder,
  type Booking, type Gym, type Member, type Slot, type Standing, type Trainer,
} from "./logic";
import { Barbell } from "./parts";
import "./theme.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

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

const TONES: Record<Standing, string> = {
  Overdue: "bg-rose-100 text-rose-800",
  "Due soon": "bg-amber-100 text-amber-900",
  Paid: "bg-emerald-100 text-emerald-900",
};

type Shared = { gym: Gym; config: Config; showToast: (text: string) => void; pay: (memberId: number) => void };

export default function GymDesk({ config = defaultConfig }: { config?: Config }) {
  const gym = store.use();
  const [mode, setMode] = useState<"desk" | "member">("desk");
  const [memberId, setMemberId] = useState(2);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [toast, showToast] = useToast();

  if (!gym) return <p className="p-8">Opening the gym…</p>;

  const today = todayInIndia();
  const paying = gym.members.find((m) => m.id === payingId);
  const owed = paying && dues(gym, paying, today);
  const shared = { gym, config, showToast, pay: setPayingId };

  return (
    <DemoShell
      brand={config}
      trade="gym-desk"
      fonts={archivo.variable}
      tagline="Members, trainers and slots"
      onSample={() => {
        store.reset();
        showToast("Sample data loaded");
      }}
      controls={
        <Segmented
          label="Whose screen to show" onDark value={mode} onChange={setMode}
          options={[{ value: "desk", label: "Gym Owner" }, { value: "member", label: "Member" }]}
        />
      }
    >
      {mode === "desk" ? <Desk {...shared} />
        : <MemberScreen {...shared} member={gym.members.find((m) => m.id === memberId) ?? gym.members[0]} choose={setMemberId} />}
      {paying && owed && owed.total > 0 && (
        <UpiModal
          name={paying.name} phone={paying.phone} purpose={owed.purpose} amount={owed.total}
          payee={config.companyName} upiId={config.upiId} close={() => setPayingId(null)}
          paid={() => {
            store.set(settle(gym, paying.id, today));
            setPayingId(null);
            showToast(`${inr(owed.total)} marked as paid`);
          }}
        />
      )}
      {toast}
    </DemoShell>
  );
}

const TABS = ["Members", "Slots", "Trainers", "Payments"] as const;

function Desk(props: Shared) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Members");
  return (
    <div>
      <div role="group" aria-label="Section" className="mb-5 grid grid-cols-4 border-b border-line lg:max-w-3xl">
        {TABS.map((name) => (
          <button
            key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}
            className="-mb-px min-h-11 border-b-3 border-transparent text-sm font-semibold text-quiet hover:text-ink aria-pressed:border-brand aria-pressed:text-ink sm:text-base"
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "Members" ? <Members {...props} /> : tab === "Slots" ? <Slots {...props} /> : tab === "Trainers" ? <Trainers {...props} /> : <Payments {...props} />}
    </div>
  );
}

function Heading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <h1 className="text-3xl leading-none lg:text-4xl">{title}</h1>
      {action && <button type="button" className="btn btn-primary" onClick={onAction}><Plus aria-hidden className="size-4" />{action}</button>}
    </div>
  );
}

function Members({ gym, config, showToast, pay }: Shared) {
  const today = todayInIndia();
  const [filter, setFilter] = useState<Standing | "All">("All");
  const [adding, setAdding] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const count = (wanted: Standing) => gym.members.filter((m) => standing(m, today) === wanted).length;
  const shown = gym.members
    .filter((m) => filter === "All" || standing(m, today) === filter)
    .toSorted((a, b) => a.paidUntil.localeCompare(b.paidUntil));

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = indianMobile(String(form.get("phone")));
    if (!phone) return setPhoneError("Enter a 10-digit mobile number.");
    const name = String(form.get("name")).trim();
    store.set({ ...gym, members: [...gym.members, { id: nextId(gym.members), name, phone, plan: form.get("plan") as Plan, paidUntil: today }] });
    setAdding(false);
    setFilter("All");
    showToast(`${name} added. The first fee is due today.`);
  }

  return (
    <>
      <Heading title="Members" action="Add member" onAction={() => { setPhoneError(""); setAdding(true); }} />
      <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-6 lg:max-w-3xl">
        <PlateButton label="All members" plate="#2f6fd0" value={gym.members.length} active={filter === "All"} onClick={() => setFilter("All")} />
        <PlateButton label="Overdue" plate="#d4343c" value={count("Overdue")} active={filter === "Overdue"} onClick={() => setFilter("Overdue")} />
        <PlateButton label="Due in 5 days" plate="#ffcf1f" value={count("Due soon")} active={filter === "Due soon"} onClick={() => setFilter("Due soon")} />
        <PlateButton label="Paid up" plate="#2f9e58" value={count("Paid")} active={filter === "Paid"} onClick={() => setFilter("Paid")} />
      </div>
      {shown.length === 0 ? <div className="mt-4"><EmptyState text="No members here." action="Show all members" onAction={() => setFilter("All")} /></div> : (
        <ul className="mt-6 grid gap-2 xl:grid-cols-2">
          {shown.map((member) => {
            const status = standing(member, today);
            const { total, purpose } = dues(gym, member, today);
            return (
              <li key={member.id} className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                <div className="min-w-0 flex-1 basis-56">
                  <h2 className="font-bold break-words">{member.name} <span className={`pill ml-1 ${TONES[status]}`}>{status}</span></h2>
                  <p className="text-sm text-quiet">{member.plan}, {status === "Overdue" ? "ran out" : "runs until"} {formatDate(member.paidUntil)}</p>
                  {total > 0 && <p className="text-sm"><strong className="font-bold">{inr(total)}</strong> for {purpose}</p>}
                </div>
                {total > 0 && (
                  <div className="flex gap-2 max-sm:w-full">
                    <a
                      className="btn btn-whatsapp px-3 max-sm:flex-1" target="_blank" rel="noreferrer" aria-label={`Send fee reminder to ${member.name}`}
                      href={whatsappLink(feeReminder(gym, member, config.companyName, today), member.phone)} onClick={() => showToast("WhatsApp message ready")}
                    >
                      <BellRing aria-hidden className="size-4" />Remind
                    </a>
                    <button type="button" aria-label={`Collect fee from ${member.name}`} className="btn btn-outline px-3 max-sm:flex-1" onClick={() => pay(member.id)}><IndianRupee aria-hidden className="size-4" />Collect</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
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

/** A weight plate that filters the list. */
function PlateButton({ label, plate, value, active, onClick }: { label: string; plate: string; value: number; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="relative grid justify-items-center gap-3 text-center">
      <span aria-hidden style={{ "--plate": plate } as CSSProperties} className="plate aspect-square w-full max-w-36" />
      {/* Sits on the hub, outside the plate, so it stays upright when the plate turns. */}
      <span className="absolute inset-x-0 top-0 mx-auto grid aspect-square w-full max-w-36 place-items-center"><span className="display text-xl leading-none sm:text-4xl">{value}</span></span>
      <span className="text-sm leading-tight font-semibold">{label}</span>
    </button>
  );
}

function Slots({ gym, config, showToast }: Shared) {
  const today = todayInIndia();
  const [date, setDate] = useState(today);
  const change = (slot: Slot, part: Partial<Slot>) => store.set({ ...gym, slots: gym.slots.map((s) => (s.time === slot.time ? { ...s, ...part } : s)) });

  return (
    <>
      <Heading title="Slots" />
      <p className="text-quiet">Open the hours you want and set how many people can come. Changes apply to every day.</p>
      <DayStrip today={today} value={date} onChange={setDate} />
      <ul className="mt-4 grid items-start gap-2 xl:grid-cols-2">
        {gym.slots.map((slot) => {
          const booked = bookedAt(gym, date, slot.time);
          return (
            <li key={slot.time} className="card p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <h2 className={`w-20 font-bold ${slot.open ? "" : "text-quiet line-through"}`}>{formatTime(slot.time)}</h2>
                <div className="min-w-40 flex-1 basis-40">
                  {(slot.open || booked.length > 0) && <Barbell taken={booked.length} places={slot.open ? slot.places : 0} />}
                  <p className="mt-1 text-sm text-quiet">{slot.open ? `${booked.length} of ${slot.places} booked` : booked.length ? `Closed, ${booked.length} already booked` : "Closed"}</p>
                </div>
                <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
                  {slot.open && (
                    <div className="flex items-center">
                      <button type="button" aria-label={`One place fewer at ${formatTime(slot.time)}`} className="btn btn-outline px-3" disabled={slot.places <= 1} onClick={() => change(slot, { places: slot.places - 1 })}><Minus aria-hidden className="size-4" /></button>
                      <span aria-live="polite" className="w-10 text-center font-bold"><span className="sr-only">Places: </span>{slot.places}</span>
                      <button type="button" aria-label={`One place more at ${formatTime(slot.time)}`} className="btn btn-outline px-3" disabled={slot.places >= MAX_PLACES} onClick={() => change(slot, { places: slot.places + 1 })}><Plus aria-hidden className="size-4" /></button>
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
                    <span className="flex h-7 w-12 rounded-full bg-stone-400 p-1 group-aria-checked:justify-end group-aria-checked:bg-emerald-700"><span className="size-5 rounded-full bg-surface" /></span>
                    <span className="w-12 text-left">{slot.open ? "Open" : "Closed"}</span>
                  </button>
                </div>
              </div>
              {booked.length > 0 && (
                <ul className="mt-3 grid gap-1 border-l-3 border-brand pl-3 sm:ml-24">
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
          className="btn px-3 text-emerald-300 hover:bg-white/10" target="_blank" rel="noreferrer" aria-label={`Send visit reminder to ${member.name}`}
          href={whatsappLink(visitReminder(member, booking, trainer, gymName), member.phone)} onClick={() => showToast("WhatsApp message ready")}
        >
          <BellRing aria-hidden className="size-4" />Remind
        </a>
      )}
    </li>
  );
}

function Portrait({ id, className }: { id: number; className: string }) {
  const [shirt, skin, hair] = [["#c2410c", "#b97a56", "#1c1917"], ["#0f766e", "#d6a077", "#3b2417"], ["#1d4ed8", "#8d5a3a", "#111827"], ["#a16207", "#c68e65", "#292524"]][(id - 1) % 4];
  return (
    <svg aria-hidden viewBox="0 0 80 80" className={className}>
      <rect width="80" height="80" fill="#f5e6d3" />
      <path d="M10 80c0-19 12-27 30-27s30 8 30 27z" fill={shirt} />
      <path d="M33 44h14v12c-3 5-11 5-14 0z" fill={skin} />
      <circle cx="40" cy="34" r="14" fill={skin} />
      {id % 2 ? <path d="M26 33c-2-14 6-19 14-19s16 5 14 19c-3-7-6-9-14-9s-11 2-14 9z" fill={hair} />
        : <path d="M25 48c-5-20 1-34 15-34s20 14 15 34c-3-3-2-13-4-19-8 0-13-2-16-5-3 4-6 10-6 14s-1 8-4 10z" fill={hair} />}
    </svg>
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
    showToast(`${trainer.name} removed`);
  }

  const open = (who: Trainer | "new") => { setTimesError(""); setEditing(who); };

  return (
    <>
      <Heading title="Trainers" action="Add trainer" onAction={() => open("new")} />
      {gym.trainers.length === 0 ? <div className="mt-4"><EmptyState text="No trainers yet." action="Add trainer" onAction={() => open("new")} /></div> : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {gym.trainers.map((trainer) => (
            <li key={trainer.id} className="card flex flex-col overflow-hidden">
              <div className="flex">
                <Portrait id={trainer.id} className="w-28 shrink-0 self-stretch bg-[#f5e6d3]" />
                <div className="min-w-0 p-4">
                  <h2 className="font-bold break-words">{trainer.name}</h2>
                  <p className="text-sm text-quiet">{trainer.skill}, {trainer.years} {trainer.years === 1 ? "year" : "years"}</p>
                  <p className="mt-1 font-bold">{trainer.fee ? `${inr(trainer.fee)} a session` : "Free sessions"}</p>
                </div>
              </div>
              <p className="border-t border-line px-4 py-3 text-sm text-quiet">{trainer.times.map(formatTime).join(", ")}</p>
              <div className="mt-auto flex gap-2 px-4 pb-4">
                <button type="button" aria-label={`Edit ${trainer.name}`} className="btn btn-outline flex-1" onClick={() => open(trainer)}><Pencil aria-hidden className="size-4" />Edit profile</button>
                <button type="button" aria-label={`Remove ${trainer.name}`} className="btn px-3 text-late hover:bg-late/10" onClick={() => remove(trainer)}><Trash2 aria-hidden className="size-4" /></button>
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
      <Heading title="Payments" />
      <dl className="mt-4 grid grid-cols-3 divide-x divide-line border-y border-line py-4">
        {[["Received today", sum(today)], ["This month", sum(`${today.slice(0, 7)}-01`)], ["Still to collect", owed]].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end px-3 first:pl-0">
            <dt className="text-sm text-quiet">{label}</dt>
            <dd className="display text-lg sm:text-3xl lg:text-4xl">{inr(Number(value))}</dd>
          </div>
        ))}
      </dl>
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

function MemberScreen({ gym, member, choose, pay, showToast }: Shared & { member?: Member; choose: (id: number) => void }) {
  const today = todayInIndia();
  const now = timeInIndia();
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [trainerId, setTrainerId] = useState<number | null>(null);

  if (!member) return <EmptyState text="No members yet." action="Load Sample Data" onAction={store.reset} />;

  const status = standing(member, today);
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

      <section aria-label="Membership" className="mt-4 rounded-(--radius) bg-[#ffcf1f] p-5 text-[#17181b]">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl leading-tight break-words">{member.name}</h1>
          <span className={`pill ${TONES[status]}`}>{status}</span>
        </div>
        <p className="mt-1 text-[#3b3520]">{member.plan} plan, {status === "Overdue" ? "ran out" : "runs until"} {formatDate(member.paidUntil)}</p>
        {total > 0 && (
          <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-[#17181b] pt-4">
            <p><strong className="block text-3xl font-extrabold">{inr(total)}</strong><span className="text-sm text-[#3b3520]">for {purpose}</span></p>
            <button type="button" className="btn bg-[#17181b] text-white hover:bg-black" onClick={() => pay(member.id)}>Pay by UPI</button>
          </div>
        )}
      </section>

      {mine.length > 0 && (
        <section aria-labelledby="mine" className="mt-6">
          <h2 id="mine" className="text-lg font-bold">Your bookings</h2>
          <ul className="card mt-2 divide-y divide-line">
            {mine.map((b) => (
              <li key={b.id} className="flex items-center gap-3 p-4">
                <CalendarCheck aria-hidden className="size-6 shrink-0 text-brand" />
                <p className="min-w-0 flex-1"><strong className="block font-bold">{formatDate(b.date)}, {formatTime(b.time)}</strong>{b.trainerId !== null && <span className="text-sm text-quiet">With {trainerName(gym, b)}, {b.fee === 0 ? "free" : `${inr(b.fee)} ${b.paid ? "paid" : "due"}`}</span>}</p>
                {b.paid && b.fee > 0 ? <span className="max-w-28 text-right text-sm text-quiet">Ask the gym to cancel</span> : (
                  <button
                    type="button" className="btn px-3 text-late hover:bg-late/10" aria-label={`Cancel ${formatDate(b.date)}, ${formatTime(b.time)}`}
                    onClick={() => { store.set({ ...gym, bookings: gym.bookings.filter((other) => other.id !== b.id) }); showToast("Booking cancelled"); }}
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
                className="min-h-14 rounded-(--control-radius) border border-edge bg-surface px-3 py-2 text-left hover:border-brand disabled:border-line disabled:bg-ink/5 disabled:text-quiet aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand"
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
                  className="flex min-h-14 items-center gap-3 overflow-hidden rounded-(--control-radius) border border-edge pr-3 text-left hover:border-brand aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand"
                >
                  {trainer ? <Portrait id={trainer.id} className="size-16 shrink-0" /> : null}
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
