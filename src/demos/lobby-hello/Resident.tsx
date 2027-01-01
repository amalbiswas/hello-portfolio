"use client";

import { Check, CircleAlert, Hourglass } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { addDays, inr, todayInIndia } from "@/shared/format";
import { upiLink } from "@/shared/upi";
import { MainAction } from "@/shared/ui/AppShell";
import { Art, type Drawing } from "@/shared/ui/Art";
import { DayStrip, Modal } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { DAYS_AHEAD, MAX_TEXT, type defaultConfig } from "./config";
import { boardOf, flatsIn, ownerOf, same, setBooking, slotState, slotText, started, takenIn, towerName, type Board, type Complex, type Mine, type Person, type Slot, type Taken } from "./logic";
import { Calendar, FormModal, longDay, Notice, TEXT, Title } from "./parts";
import { cancelOnline, isToken, join, readLink, request, sayPaid, type Visit } from "./shared";
import { place, settle, store, type Toast } from "./store";

const SAYS = {
  Booked: { text: "Booked for you", Icon: Check },
  Held: { text: "Held for you until you pay", Icon: Hourglass },
  Paid: { text: "Management is checking your payment", Icon: Hourglass },
  Refused: { text: "Management didn't get the payment, so the slot is free again.", Icon: CircleAlert },
};
const SLOT_SAYS = { Free: "Free", Held: "Held, payment check", Booked: "Booked", Over: "Over" };

/** Management names its own places, so the drawing goes by words in the name. */
const pictureOf = (name: string): Drawing => /tennis board|table|game|carrom/i.test(name) ? "table" : /court|badminton|tennis|sport|gym/i.test(name) ? "court" : /terrace|roof|garden|lawn/i.test(name) ? "terrace" : /lounge|guest|club/i.test(name) ? "sofa" : "hall";

/** The booking screen. `book`, `pay` and `cancel` return false when it didn't work. */
function Book({ board, taken, mine, payee, waiting, book, pay, cancel }: {
  board: Board; taken: Taken[]; mine: Mine[]; payee: string; /** Why this person can't book yet. */ waiting?: string;
  book: (slot: Slot) => Promise<boolean>; pay: (id: string) => Promise<unknown>; cancel: (id: string) => Promise<unknown>;
}) {
  const today = todayInIndia();
  const [facilityId, setFacility] = useState(board.facilities[0]?.id);
  const [day, setDay] = useState(addDays(today, 1));
  const [slot, setSlot] = useState<number | null>(null);
  const [paying, setPaying] = useState<Slot | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<unknown>) => { setBusy(true); try { await work(); } finally { setBusy(false); } };

  const facility = board.facilities.find((f) => f.id === facilityId) ?? board.facilities[0];
  if (!facility) return <Notice title="Nothing to book yet" text="Management hasn't added a hall, court or lounge." />;
  const at = (n: number): Slot => ({ facility: facility.id, day, slot: n });
  const free = slot !== null && slotState(facility, taken, at(slot)) === "Free";
  const due = paying && mine.find((m) => same(m, paying) && m.state === "Held" && !m.paid);
  const dueFor = due && board.facilities.find((f) => f.id === due.facility);
  const listed = mine.filter((m) => m.state === "Refused" || m.day >= today).toSorted((a, b) => a.day.localeCompare(b.day) || a.slot - b.slot);

  return (
    <div className="mx-auto grid max-w-6xl gap-x-12 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0">
        <Title text="Book a place" sub="Pick a place, a day and a free time." />
        <div role="group" aria-label="Place" className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 py-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {board.facilities.map((f) => (
            <button key={f.id} type="button" aria-pressed={f.id === facility.id} className="card flex w-36 shrink-0 flex-col p-2 text-left leading-tight hover:border-ink aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand" onClick={() => { setFacility(f.id); setSlot(null); }}>
              <span className="w-full rounded-[calc(var(--radius)-5px)] bg-[color-mix(in_srgb,var(--brand-primary)_9%,white)] py-2"><Art name={pictureOf(f.name)} className="mx-auto h-16" /></span>
              <strong className="mt-2 px-1 font-semibold break-words">{f.name}</strong><span className="px-1 pb-1 text-sm text-quiet">{f.price ? inr(f.price) : "Free"}</span>
            </button>
          ))}
        </div>
        <DayStrip today={today} value={day} onChange={(d) => { setDay(d); setSlot(null); }} />
        <label className="mt-2 flex items-center gap-3 text-sm font-semibold">Another date<input type="date" className="field mt-0 w-auto" min={today} max={addDays(today, DAYS_AHEAD)} value={day} onChange={(e) => { const d = e.target.value; if (d >= today && d <= addDays(today, DAYS_AHEAD)) { setDay(d); setSlot(null); } }} /></label>
        <h2 className="title mt-4 text-lg">{facility.name}, {longDay(day)}</h2>
        <p className="text-quiet">{facility.price ? `${inr(facility.price)} for each slot` : "Free of charge"}</p>
        <div role="group" aria-label="Time" className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-3">
          {facility.slots.map((times, n) => {
            const state = slotState(facility, taken, at(n));
            const event = taken.find((t) => same(t, at(n)))?.title;
            return (
              <button key={n} type="button" disabled={state !== "Free"} aria-pressed={slot === n && free} onClick={() => setSlot(n)}
                className={`flex min-h-16 min-w-0 flex-col justify-center rounded-(--control-radius) border px-3 py-2 text-left leading-snug font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand ${{ Free: "border-edge hover:border-ink", Held: "border-[#dcb65a] bg-[#fdf0cf] text-[#614300]", Booked: "border-line bg-[#ecebf1] text-quiet", Over: "border-line text-quiet" }[state]}`}>
                <span>{slotText(times)}</span><span className="max-w-full truncate text-sm font-normal">{event || (slot === n && free ? "Your choice" : SLOT_SAYS[state])}</span>
              </button>
            );
          })}
        </div>
        {waiting ? <p role="status" className="mt-3 flex gap-2 font-semibold"><Hourglass aria-hidden className="mt-0.5 size-5 shrink-0" />{waiting}</p> : free && (
          <MainAction>
            <button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={busy} onClick={() => run(async () => {
              if (await book(at(slot))) { setPaying(at(slot)); setSlot(null); }
            })}>{busy ? "Booking…" : facility.price ? `Book and pay ${inr(facility.price)}` : "Book this slot"}</button>
          </MainAction>
        )}
      </div>
      <section aria-labelledby="mine" className="max-lg:mt-8">
        <h2 id="mine" className="title text-lg">Your bookings</h2>
        {listed.length === 0 ? <p className="mt-1 text-quiet">You have none yet.</p> : (
          <ul className="mt-2 grid gap-3">
            {listed.map((m) => {
              const its = board.facilities.find((f) => f.id === m.facility);
              if (!its) return null;
              const { text, Icon } = SAYS[m.state === "Held" && m.paid ? "Paid" : m.state];
              return (
                <li key={m.id} className="card p-4">
                  <p className="text-lg font-bold">{its.name}</p>
                  <p>{longDay(m.day)}, {slotText(its.slots[m.slot])}</p>
                  <p className={`mt-2 flex gap-2 font-semibold ${m.state === "Refused" ? "text-late" : "text-quiet"}`}><Icon aria-hidden className="mt-0.5 size-5 shrink-0" />{text}</p>
                  <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
                    {m.state === "Held" && !m.paid && <button type="button" className="btn btn-primary" onClick={() => setPaying(m)}>Pay {inr(its.price)}</button>}
                    {(m.state === "Refused" || !started(its, m)) && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => run(() => cancel(m.id))}>{m.state === "Refused" ? "Remove this" : "Cancel booking"}</button>}
                  </div>
                  {m.state === "Booked" && its.price > 0 && !started(its, m) && <p className="mt-2 text-sm text-quiet">If you cancel, ask management about a refund.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {due && dueFor && (
        <Modal title={`Pay ${inr(dueFor.price)}`} onClose={() => setPaying(null)}>
          <QrCode text={upiLink(board.upiId, payee, dueFor.price)} label="UPI QR code" />
          <p className="mt-2 text-center text-sm text-quiet">Demo code only. It can&apos;t take a real payment.</p>
          <p className="mt-3">The slot is held for you. Management checks the payment, then confirms the booking.</p>
          <button type="button" className="btn btn-primary mt-4 min-h-12 w-full text-base" disabled={busy} onClick={() => run(async () => { await pay(due.id); setPaying(null); })}>I have paid</button>
          <button type="button" className="btn btn-outline mt-2 w-full" onClick={() => setPaying(null)}>Pay later</button>
        </Modal>
      )}
    </div>
  );
}

/** A resident's or family member's booking screen, tried out on management's own device. */
export function HereBook({ c, me, config, showToast }: { c: Complex; me: Person; config: typeof defaultConfig; showToast: Toast }) {
  return (
    <Book board={boardOf(c, config.upiId)} taken={takenIn(c.bookings)} mine={c.bookings.filter((b) => b.person === me.id)} payee={config.companyName}
      book={async (slot) => { const problem = await place({ ...slot, person: me.id, title: "" }); if (problem) showToast(problem); return !problem; }}
      pay={async (id) => store.update((now) => setBooking(now, id, { paid: true }))}
      cancel={async (id) => {
        const booking = c.bookings.find((b) => b.id === id);
        if (!booking) return;
        const problem = await settle(booking, "Free");
        showToast(problem || "Removed");
      }} />
  );
}

/** A flat's people, and whether neighbours may contact them. */
export function MyFlat({ c, me, showToast }: { c: Complex; me: Person; showToast: Toast }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="mx-auto max-w-2xl">
      <Title text={`Flat ${me.flat}`} sub="People who live here"><button type="button" className="btn btn-primary shrink-0" onClick={() => setAdding(true)}>Add family</button></Title>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {c.people.filter((p) => p.flat === me.flat).map((p) => <li key={p.id} className="flex min-h-14 items-center justify-between gap-3 py-2"><span><strong className="font-semibold">{p.name}</strong><span className="block text-quiet">{p.role}</span></span><span className="text-sm text-quiet">{p.state === "Waiting" ? "Waiting for management" : "Approved"}</span></li>)}
      </ul>
      <label className="mt-5 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-(--brand-primary)" checked={me.listed} onChange={() => store.update((now) => ({ ...now, people: now.people.map((p) => (p.id === me.id ? { ...p, listed: !p.listed } : p)) }))} />Let neighbours find and contact me</label>
      <p className="text-sm text-quiet">It is off until you turn it on. Security can always reach your flat.</p>
      {adding && (
        <FormModal title="Add a family member" button="Ask management to approve" close={() => setAdding(false)} save={({ name }) => {
          store.update((now) => ({ ...now, people: [...now.people, { id: `here-${Date.now()}`, name, flat: me.flat, role: "Family", state: "Waiting", listed: false, online: false }] }));
          showToast(`${name} is waiting for management`);
          return "";
        }}>
          <label className="label">Name<input className="field" name="name" maxLength={MAX_TEXT} {...TEXT} /></label>
        </FormModal>
      )}
    </div>
  );
}

const key = (guest: string) => `lobby-hello-me-${guest}`;
function remembered(guest: string): string | null {
  try { const token = localStorage.getItem(key(guest)); return token && isToken(token) ? token : null; } catch { return null; }
}

/** The pages behind the residents' link, on their own phones. */
export function Phone({ guest, place: at, showToast }: { guest: string; place?: string; showToast: Toast }) {
  const [token, setToken] = useState(() => remembered(guest));
  const [visit, setVisit] = useState<Visit | "loading" | "gone" | "offline">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    async function enter() {
      // A damaged link has no valid token, and the database would refuse it.
      if (!isToken(guest)) return setVisit("gone");
      try {
        const found = await readLink(guest, token);
        if (!left) setVisit(found ?? "gone");
      } catch {
        if (!left) setVisit("offline");
      }
    }
    void enter();
    return () => { left = true; };
  }, [guest, token, attempt]);

  const refresh = async () => setVisit((await readLink(guest, token)) ?? "gone");
  const check = useEffectEvent(() => {
    // A missed check is harmless: the next one catches up.
    if (!document.hidden) refresh().catch(() => {});
  });
  const open = typeof visit === "object";
  useEffect(() => {
    if (!open) return;
    const look = () => check();
    const timer = setInterval(look, 3000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [open]);

  if (visit === "loading") return <p className="py-8 text-center">Opening the calendar…</p>;
  if (visit === "gone") return <Notice title="This link has closed" text="Links in this demo work for 24 hours. Please ask management for a new one." />;
  if (visit === "offline")
    return <Notice title="The page didn't load" text="Check your signal, then try again."><button type="button" className="btn btn-primary mt-4" onClick={() => { setVisit("loading"); setAttempt(attempt + 1); }}>Try again</button></Notice>;

  const { board, me } = visit;
  if (at === "calendar") return <Calendar board={board} taken={visit.taken} />;
  if (!me || me.state === "Declined")
    return <JoinForm key={me?.state} name={visit.name} board={board} declined={me !== null} ask={async (name, flat, role) => {
      try {
        const made = await join(guest, name, flat, role);
        if (!made) return showToast("This link can't take more people. Please ask management.");
        try { localStorage.setItem(key(guest), made); } catch { /* Storage is blocked, so the page works until it closes. */ }
        setVisit("loading");
        setToken(made);
      } catch { showToast("No signal. Please try again."); }
    }} />;

  /** Runs one request, shows its result, and says so when there is no signal. */
  async function tell(work: () => Promise<string>): Promise<boolean> {
    try {
      const problem = await work();
      await refresh().catch(() => {});
      if (problem) showToast(problem);
      return !problem;
    } catch {
      showToast("No signal. Please try again.");
      return false;
    }
  }
  return (
    <>
      <p className="mx-auto max-w-6xl text-quiet">{me.name}, flat {me.flat}</p>
      <Book board={board} taken={visit.taken} mine={visit.mine} payee={visit.name} waiting={me.state === "Waiting" ? "Management is checking your name. You can book once they approve." : undefined}
        book={(slot) => tell(async () => {
          const result = await request(token!, slot);
          return result === "ok" ? "" : result === "taken" ? "Someone has just taken that slot. Please pick another." : result === "busy" ? "You have five bookings already. Cancel one to book more." : result === "waiting" ? "Management hasn't approved you yet." : "This link has closed.";
        })}
        pay={(id) => tell(async () => ((await sayPaid(token!, id)) ? "" : "Management has already answered this."))}
        cancel={(id) => tell(async () => ((await cancelOnline(token!, id)) ? "" : "This can't be cancelled any more."))} />
    </>
  );
}

function JoinForm({ name, board, declined, ask }: { name: string; board: Board; declined: boolean; ask: (name: string, flat: string, role: Person["role"]) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <form className="mx-auto grid max-w-md gap-4" onSubmit={async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setBusy(true);
      await ask(String(form.get("name")).trim(), String(form.get("flat")), form.get("role") === "Family" ? "Family" : "Owner");
      setBusy(false);
    }}>
      <Title text={declined ? "Management didn't approve that" : `Hello from ${name}`} sub={declined ? "Please check the name and flat, then ask again." : "Tell management who you are. After they approve, you can book."} />
      <label className="label">Your name<input className="field" name="name" maxLength={MAX_TEXT} {...TEXT} /></label>
      <label className="label">Your flat<select className="field" name="flat" required>{board.towers.map((t) => <optgroup key={t.code} label={towerName(t)}>{flatsIn(t).map((f) => <option key={f}>{f}</option>)}</optgroup>)}</select></label>
      <label className="label">You are<select className="field" name="role"><option value="Owner">The owner</option><option value="Family">A family member</option></select></label>
      <p className="text-sm text-quiet">This is a demo, so a made-up name is best. It is deleted in about 24 hours. Only management sees it.</p>
      <button className="btn btn-primary min-h-12 text-base" disabled={busy}>{busy ? "Sending…" : "Ask to join"}</button>
    </form>
  );
}

/** Who the resident and family screens belong to. */
export const viewer = (c: Complex, role: "resident" | "family"): Person | undefined =>
  c.people.find((p) => p.id === (role === "family" ? "here-2" : "here-1")) ?? ownerOf(c, "B-304");
