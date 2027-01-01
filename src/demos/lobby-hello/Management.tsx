"use client";

import { ArrowLeft, Check, Copy, ExternalLink, Pencil, Plus, QrCode as QrIcon, X } from "lucide-react";
import { useState } from "react";
import { addDays, formatDate, formatTime, inr, todayInIndia } from "@/shared/format";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { DAYS_AHEAD, JOBS, MAX_FACILITIES, MAX_FLOORS, MAX_NOTICES, MAX_PER_FLOOR, MAX_PRICE, MAX_TEXT, MAX_TOWERS, PATTERNS, type defaultConfig } from "./config";
import { allFlats, approvalProblem, boardOf, countFlats, flatsIn, flatState, ownerOf, shareOpen, slotState, slotText, takenIn, towerName, unshare, waiting, type Booking, type Complex, type Facility, type FlatState, type Tower } from "./logic";
import { Calendar, FormModal, longDay, TEXT, Title } from "./parts";
import { closeLink, openLink } from "./shared";
import { admit, place, settle, store, type Toast } from "./store";

type Props = { c: Complex; config: typeof defaultConfig; showToast: Toast };
const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((i) => i.id)) + 1;

/** One list of everything that waits for management. */
export function Approvals({ c, showToast }: Omit<Props, "config">) {
  const [busy, setBusy] = useState(false);
  const today = todayInIndia();
  const { payments, people } = waiting(c);
  const count = payments.length + people.length;
  const act = async (work: Promise<string>, done: string) => { setBusy(true); showToast((await work) || done); setBusy(false); };
  const what = (b: Booking) => { const f = c.facilities.find((x) => x.id === b.facility); return f ? { name: f.name, price: f.price, when: `${longDay(b.day)}, ${slotText(f.slots[b.slot])}` } : null; };
  const who = (b: Booking) => { const p = c.people.find((x) => x.id === b.person); return p ? `${p.name}, flat ${p.flat}` : ""; };
  const coming = c.bookings.filter((b) => b.state === "Booked" && b.day >= today).toSorted((a, b) => `${a.day}${a.slot}`.localeCompare(`${b.day}${b.slot}`)).slice(0, 6);
  return (
    <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
      <section>
        <Title text={count === 0 ? "Nothing is waiting" : count === 1 ? "1 thing needs your answer" : `${count} things need your answer`}><a href="#link" className="btn btn-outline shrink-0 px-3"><QrIcon aria-hidden className="size-4" />Share</a></Title>
        {count === 0 && <div className="mt-4"><EmptyState text="New payments and residents come here." /></div>}
        <ul className="mt-4 grid gap-3">
          {payments.map((b) => {
            const w = what(b);
            return w && (
              <li key={b.id} className="rounded-(--radius) border border-[#dcb65a] bg-[#fdf0cf] p-4">
                <h2 className="title text-lg">{b.paid ? "Payment to check" : "Not paid yet"}, {inr(w.price)}</h2>
                <p>{w.name}, {w.when}</p><p className="break-words">{who(b)}{b.paid ? ", says it is paid by UPI" : ""}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act(settle(b, "Refused"), "The slot is free again")}><X aria-hidden className="size-4" />{b.paid ? "Not received" : "Free the slot"}</button>
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => act(settle(b, "Booked"), `${w.name} is booked`)}><Check aria-hidden className="size-4" />Approve</button>
                </div>
              </li>
            );
          })}
          {people.map((p) => {
            const problem = approvalProblem(c, p);
            return (
              <li key={p.id} className="card p-4">
                <h2 className="title text-lg">{p.role === "Owner" ? "New resident" : "New family member"}</h2>
                <p className="break-words">{p.name}, {p.role === "Owner" ? "owner, " : ""}flat {p.flat}</p>
                {problem && <p className="mt-1 font-semibold text-late">{problem}</p>}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className="btn btn-outline" disabled={busy} onClick={() => act(admit(p, false), `${p.name} was declined`)}><X aria-hidden className="size-4" />Decline</button>
                  <button type="button" className="btn btn-primary" disabled={busy || problem !== ""} onClick={() => act(admit(p, true), `${p.name} is approved`)}><Check aria-hidden className="size-4" />Approve</button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="next">
        <h2 id="next" className="title text-lg">Booked next</h2>
        <p className="text-sm text-quiet">Only management sees who booked.</p>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {coming.map((b) => { const w = what(b); return w && <li key={b.id} className="py-2.5"><strong className="font-semibold">{b.title || w.name}</strong><span className="block">{w.when}</span><span className="block break-words text-quiet">{b.title ? w.name : who(b)}</span></li>; })}
        </ul>
        {coming.length === 0 && <p className="mt-2 text-quiet">Nothing is booked.</p>}
      </section>
    </div>
  );
}

export function ManagementCalendar({ c, config, showToast }: Props) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Calendar board={boardOf(c, config.upiId)} taken={takenIn(c.bookings)}><button type="button" className="btn btn-primary shrink-0" onClick={() => setAdding(true)}><Plus aria-hidden className="size-4" />Add an event</button></Calendar>
      {adding && <EventForm c={c} close={() => setAdding(false)} showToast={showToast} />}
    </>
  );
}

/** An event blocks its place, so it goes through the same check as a booking. */
function EventForm({ c, close, showToast }: { c: Complex; close: () => void; showToast: Toast }) {
  const today = todayInIndia();
  const [day, setDay] = useState(addDays(today, 1));
  const [where, setWhere] = useState("");
  const facility = c.facilities.find((f) => String(f.id) === where);
  const free = facility?.slots.map((times, slot) => ({ times, slot })).filter(({ slot }) => slotState(facility, takenIn(c.bookings), { facility: facility.id, day, slot }) === "Free");
  return (
    <FormModal title="Add an event" close={close} save={async ({ title, slot, time }) => {
      if (facility) {
        if (!slot) return "There is no free time there on this day.";
        const problem = await place({ facility: facility.id, day, slot: Number(slot), person: "", title });
        if (problem) return problem;
      } else store.update((now) => ({ ...now, events: [...now.events.filter((e) => e.day >= today), { id: nextId(now.events), title, day, time }] }));
      showToast(`${title} is on the calendar`);
      return "";
    }}>
      <label className="label">Name<input className="field" name="title" maxLength={MAX_TEXT} {...TEXT} /></label>
      <label className="label">Date<input className="field" type="date" required min={today} max={addDays(today, DAYS_AHEAD)} value={day} onChange={(e) => setDay(e.target.value)} /></label>
      <label className="label">Place<select className="field" value={where} onChange={(e) => setWhere(e.target.value)}><option value="">Somewhere else</option>{c.facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
      {free ? <label className="label">Time<select className="field" name="slot">{free.length === 0 && <option value="">No free time</option>}{free.map(({ times, slot }) => <option key={slot} value={slot}>{slotText(times)}</option>)}</select></label>
        : <label className="label">Time<input className="field" type="time" name="time" required defaultValue="18:00" /></label>}
    </FormModal>
  );
}

const WINDOWS: Record<FlatState, string> = { Approved: "border-brand bg-brand text-on-brand", Waiting: "border-[#a87a12] bg-[#fbdf9a] text-[#4f3700]", Empty: "border-edge bg-surface text-quiet" };

/** Every tower drawn from the top floor down, with one window for each flat. */
export function Flats({ c, showToast }: Omit<Props, "config">) {
  const [adding, setAdding] = useState(false);
  const [flat, setFlat] = useState("");
  const flats = allFlats(c.towers);
  const say = (list: string[]) => `${countFlats(c, list, "Approved")} approved, ${countFlats(c, list, "Waiting")} waiting, ${countFlats(c, list, "Empty")} empty`;
  return (
    <div className="mx-auto max-w-6xl">
      <Title text={`${c.towers.length} ${c.towers.length === 1 ? "building" : "buildings"}, ${flats.length} flats`} sub={say(flats)}>{c.towers.length < MAX_TOWERS && <button type="button" className="btn btn-primary shrink-0" onClick={() => setAdding(true)}><Plus aria-hidden className="size-4" />Add</button>}</Title>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">{(["Approved", "Waiting", "Empty"] as const).map((s) => <span key={s} className="flex items-center gap-2"><span className={`size-4 rounded-sm border ${WINDOWS[s]}`} />{s}</span>)}</p>
      <div className="mt-4 grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
        {c.towers.map((t) => {
          const its = flatsIn(t);
          const floors = Array.from({ length: t.floors }, (_, i) => its.slice((t.floors - 1 - i) * t.perFloor, (t.floors - i) * t.perFloor));
          return (
            <section key={t.code} aria-labelledby={`tower-${t.code}`} className="min-w-0">
              <h2 id={`tower-${t.code}`} className="title text-lg">{towerName(t)}, {its.length} flats</h2>
              <p className="text-sm text-quiet">{say(its)}</p>
              <div className="mt-2 overflow-x-auto pb-1">
                <div className="grid min-w-max gap-x-2 gap-y-3 rounded-t-lg border-x-2 border-t-8 border-[#8a84a6] bg-[#f4f2fa] p-3" style={{ gridTemplateColumns: `repeat(${t.perFloor}, minmax(2.75rem, 1fr))` }}>
                  {floors.flat().map((f) => { const s = flatState(c, f); return <button key={f} type="button" aria-label={`Flat ${f}, ${s.toLowerCase()}`} onClick={() => setFlat(f)} className={`min-h-14 rounded-sm border text-sm font-semibold hover:brightness-90 ${WINDOWS[s]}`}>{f.split("-")[1]}</button>; })}
                </div>
                <div aria-hidden className="h-2 min-w-full rounded-b-sm bg-[#8a84a6]" />
              </div>
            </section>
          );
        })}
      </div>
      {adding && (
        <FormModal title="Add a tower or block" close={() => setAdding(false)} save={({ kind, code, floors, perFloor }) => {
          const made: Tower = { kind: kind === "Block" ? "Block" : "Tower", code: code.toUpperCase(), floors: Number(floors), perFloor: Number(perFloor) };
          if (c.towers.some((t) => t.code === made.code)) return `${made.code} is already in use. Please pick another letter.`;
          store.update((now) => ({ ...now, towers: [...now.towers, made] }));
          showToast(`${towerName(made)} added`, () => store.update((now) => ({ ...now, towers: now.towers.filter((t) => t.code !== made.code) })));
          return "";
        }}>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Type<select className="field" name="kind"><option>Tower</option><option>Block</option></select></label>
            <label className="label">Letter or number<input className="field" name="code" required maxLength={3} pattern="[A-Za-z0-9]{1,3}" title="Up to 3 letters or numbers" autoComplete="off" /></label>
            <label className="label">Floors<input className="field" name="floors" type="number" inputMode="numeric" required min={1} max={MAX_FLOORS} defaultValue={4} /></label>
            <label className="label">Flats on a floor<input className="field" name="perFloor" type="number" inputMode="numeric" required min={1} max={MAX_PER_FLOOR} defaultValue={4} /></label>
          </div>
        </FormModal>
      )}
      {flat && <FlatCard key={flat} c={c} flat={flat} close={() => setFlat("")} showToast={showToast} />}
    </div>
  );
}

function FlatCard({ c, flat, close, showToast }: { c: Complex; flat: string; close: () => void; showToast: Toast }) {
  const people = c.people.filter((p) => p.flat === flat);
  const role = ownerOf(c, flat) ? "Family" : "Owner";
  return (
    <FormModal title={`Flat ${flat}`} button={role === "Owner" ? "Add the owner" : "Add family member"} close={close} save={({ name }) => {
      const id = `here-${Date.now()}`;
      store.update((now) => ({ ...now, people: [...now.people, { id, name, flat, role, state: "Approved", listed: false, online: false }] }));
      showToast(`${name} added to ${flat}`, () => store.update((now) => ({ ...now, people: now.people.filter((p) => p.id !== id) })));
      return "";
    }}>
      {people.length === 0 ? <p className="text-quiet">Nobody is registered here.</p> : <ul className="divide-y divide-line border-y border-line">{people.map((p) => <li key={p.id} className="flex justify-between gap-3 py-2"><strong className="min-w-0 font-semibold break-words">{p.name}</strong><span className="shrink-0 text-quiet">{p.role}{p.state === "Waiting" ? ", waiting" : ""}</span></li>)}</ul>}
      <label className="label">{role === "Owner" ? "Owner's name" : "Family member's name"}<input className="field" name="name" maxLength={MAX_TEXT} {...TEXT} /></label>
    </FormModal>
  );
}

type Form = "facility" | "notice" | "provider" | Facility;
export function Setup({ c, showToast }: Omit<Props, "config">) {
  const [form, setForm] = useState<Form | null>(null);
  const today = todayInIndia();
  const shared = shareOpen(c);
  /** Changes one list, and offers to take it back. */
  const change = (next: Partial<Complex>, before: Partial<Complex>, text: string) => { store.update((now) => ({ ...now, ...next })); showToast(text, () => store.update((now) => ({ ...now, ...before }))); };
  const blocks = c.bookings.filter((b) => b.title && b.day >= today);
  const events = c.events.filter((e) => e.day >= today);
  const section = (title: string, rows: React.ReactNode[], empty: string, add?: () => void) => (
    <section className="min-w-0"><div className="flex items-center justify-between gap-3"><h2 className="title text-lg">{title}</h2>{add && <button type="button" className="btn btn-outline px-3" aria-label={`Add to ${title.toLowerCase()}`} onClick={add}><Plus aria-hidden className="size-4" />Add</button>}</div>
      <ul className="mt-2 divide-y divide-line border-y border-line">{rows}</ul>{rows.length === 0 && <p className="mt-2 text-quiet">{empty}</p>}</section>
  );
  const row = (id: string | number, name: string, detail: string, remove?: () => void, edit?: () => void) => (
    <li key={id} className="flex min-h-14 items-center gap-1 py-1.5">
      <span className="min-w-0 flex-1 break-words"><strong className="font-semibold">{name}</strong><span className="block text-quiet">{detail}</span></span>
      {edit && <button type="button" className="btn px-3.5 hover:bg-ink/10" aria-label={`Change ${name}`} onClick={edit}><Pencil aria-hidden className="size-4" /></button>}
      {remove && <button type="button" className="btn px-3.5 hover:bg-ink/10" aria-label={`Remove ${name}`} onClick={remove}><X aria-hidden className="size-4" /></button>}
    </li>
  );
  return (
    <div className="mx-auto max-w-6xl">
      <Title text="Set up your complex"><a href="#link" className="btn btn-outline shrink-0"><QrIcon aria-hidden className="size-4" />Share</a></Title>
      <div className="mt-5 grid gap-x-12 gap-y-8 lg:grid-cols-2">
        {section("Places to book", c.facilities.map((f) => row(f.id, f.name, `${f.price ? inr(f.price) : "Free"}, ${f.slots.length} ${f.slots.length === 1 ? "slot" : "slots"} a day`,
          // Phones could be booking it at this moment, so a place goes only while the link is off.
          shared || c.bookings.some((b) => b.facility === f.id && b.state !== "Refused" && b.day >= today) ? undefined : () => change({ facilities: c.facilities.filter((x) => x.id !== f.id), bookings: c.bookings.filter((b) => b.facility !== f.id) }, { facilities: c.facilities, bookings: c.bookings }, `${f.name} removed`),
          () => setForm(f))), "Add a hall, court or lounge.", c.facilities.length < MAX_FACILITIES ? () => setForm("facility") : undefined)}
        {section("Notices", c.notices.map((n) => row(n.id, n.title, n.text, () => change({ notices: c.notices.filter((x) => x.id !== n.id) }, { notices: c.notices }, "Notice removed"))), "Nothing is on the board.", c.notices.length < MAX_NOTICES ? () => setForm("notice") : undefined)}
        {section("Events", [
          ...blocks.map((b) => { const f = c.facilities.find((x) => x.id === b.facility); return f ? row(b.id, b.title, `${f.name}, ${longDay(b.day)}, ${slotText(f.slots[b.slot])}`, async () => showToast((await settle(b, "Free")) || `${b.title} removed, and ${f.name} is free`)) : null; }),
          ...events.map((e) => row(e.id, e.title, `${longDay(e.day)}, ${formatTime(e.time)}`, () => change({ events: c.events.filter((x) => x.id !== e.id) }, { events: c.events }, `${e.title} removed`))),
        ], "Add one from the calendar.")}
        {section("Service providers", c.providers.map((p) => row(p.id, p.name, `${p.job}, ${p.hours}`, () => change({ providers: c.providers.filter((x) => x.id !== p.id) }, { providers: c.providers }, `${p.name} removed`))), "Add an electrician, plumber or doctor.", () => setForm("provider"))}
      </div>
      {form === "notice" && (
        <FormModal title="New notice" button="Put it on the board" close={() => setForm(null)} save={({ title, text }) => { change({ notices: [{ id: nextId(c.notices), title, text }, ...c.notices] }, { notices: c.notices }, "Everyone can see the notice"); return ""; }}>
          <label className="label">Heading<input className="field" name="title" maxLength={MAX_TEXT} {...TEXT} /></label>
          <label className="label">Message<input className="field" name="text" maxLength={200} {...TEXT} /></label>
        </FormModal>
      )}
      {form === "provider" && (
        <FormModal title="New service provider" close={() => setForm(null)} save={({ name, job, hours }) => { change({ providers: [...c.providers, { id: nextId(c.providers), name, job, hours }] }, { providers: c.providers }, `${name} added`); return ""; }}>
          <label className="label">Name<input className="field" name="name" maxLength={MAX_TEXT} {...TEXT} /></label>
          <label className="label">Work<select className="field" name="job">{JOBS.map((j) => <option key={j}>{j}</option>)}</select></label>
          <label className="label">Hours<input className="field" name="hours" maxLength={MAX_TEXT} placeholder="9 AM to 8 PM" {...TEXT} /></label>
          <p className="text-sm text-quiet">A real setup would also keep the phone number.</p>
        </FormModal>
      )}
      {(form === "facility" || (form && typeof form === "object")) && <FacilityForm c={c} facility={form === "facility" ? null : form} close={() => setForm(null)} save={(facilities, text) => change({ facilities }, { facilities: c.facilities }, text)} />}
    </div>
  );
}

function FacilityForm({ c, facility, close, save }: { c: Complex; facility: Facility | null; close: () => void; save: (facilities: Facility[], text: string) => void }) {
  return (
    <FormModal title={facility ? `Change ${facility.name}` : "New place to book"} close={close} save={({ name, price, pattern }) => {
      const next: Facility = { id: facility?.id ?? nextId(c.facilities), name, price: Number(price), slots: facility?.slots ?? PATTERNS[pattern] };
      save(facility ? c.facilities.map((f) => (f.id === facility.id ? next : f)) : [...c.facilities, next], `${name} saved`);
      return "";
    }}>
      <label className="label">Name<input className="field" name="name" maxLength={MAX_TEXT} defaultValue={facility?.name} {...TEXT} /></label>
      <label className="label">Price for each slot (₹), 0 if free<input className="field" name="price" type="number" inputMode="numeric" required min={0} max={MAX_PRICE} step={1} defaultValue={facility?.price ?? 0} /></label>
      {!facility && <label className="label">Times<select className="field" name="pattern">{Object.keys(PATTERNS).map((p) => <option key={p}>{p}</option>)}</select></label>}
    </FormModal>
  );
}

/** The one link and QR code that residents open on their own phones. */
export function ShareLink({ c, config, showToast }: Props) {
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const share = shareOpen(c) ? c.share : null;
  const link = share ? `${window.location.origin}${window.location.pathname}#join/${share.guest}` : "";

  async function open() {
    setBusy(true);
    try {
      const made = await openLink(config.companyName, c, config.upiId, todayInIndia());
      store.update((now) => ({ ...now, share: { ...made, at: new Date().toISOString() } }));
    } catch {
      showToast("The link couldn't be made. Check your signal, then try again.");
    }
    setBusy(false);
  }
  async function stop() {
    setSure(false);
    setBusy(true);
    try {
      await closeLink(share!.staff);
      store.update(unshare);
      showToast("The residents' link has stopped working");
    } catch {
      showToast("No signal. The link still works, so please try again.");
    }
    setBusy(false);
  }
  return (
    <div className="mx-auto max-w-xl">
      <a href="#" className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />Back</a>
      <Title text={share ? "Scan to open it on a phone" : "Let residents book from their phones"} />
      {!share ? (
        <>
          <p className="mt-2">Residents open one link, say who they are, and book after you approve them. Two people can&apos;t get the same slot.</p>
          <p className="mt-2 text-quiet">This keeps the sample calendar, notices and requests online for about 24 hours. Please don&apos;t use real names.</p>
          <button type="button" className="btn btn-primary mt-4 min-h-12 w-full text-base sm:w-auto" disabled={busy} onClick={open}>{busy ? "Making the link…" : "Make the link"}</button>
        </>
      ) : (
        <>
          <p className="mt-1 text-quiet">Keep this app open here, because requests arrive on this device. The link works until {formatDate(todayInIndia(new Date(Date.parse(share.at) + 24 * 3600_000)))}, for 24 hours in all.</p>
          <div className="card mt-4 p-5 text-center">
            <QrCode text={link} label="QR code that opens the residents' page" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-outline" onClick={async () => {
                try { await navigator.clipboard.writeText(link); showToast("Link copied"); } catch { showToast("Copying is blocked here. Use Open instead."); }
              }}><Copy aria-hidden className="size-4" />Copy</button>
              <a className="btn btn-outline" target="_blank" rel="noreferrer" href={link}><ExternalLink aria-hidden className="size-4" />Open</a>
            </div>
          </div>
          <button type="button" className="btn btn-outline mt-4 w-full" disabled={busy} onClick={() => setSure(true)}>Stop the link</button>
          {sure && <Modal title="Stop the link?" onClose={() => setSure(false)}><p>Residents&apos; phones stop working. Requests you haven&apos;t answered are deleted. Approved people and bookings stay here.</p><button type="button" className="btn btn-primary mt-4 w-full" onClick={stop}>Stop it</button></Modal>}
        </>
      )}
    </div>
  );
}
