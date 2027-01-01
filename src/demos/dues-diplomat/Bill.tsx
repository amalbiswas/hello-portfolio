"use client";

import { ArrowLeft, Check, ClipboardCheck, FileText, IndianRupee, Mail, MessageCircle, MessageSquareReply, Pencil, X } from "lucide-react";
import { useState } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { Modal } from "@/shared/ui/kit";
import { MAX_MESSAGE, whatsappLink } from "@/shared/whatsapp";
import { LANGUAGES } from "./config";
import { BillForm, PaymentForm, ReplyForm } from "./forms";
import { count, entry, habits, interest, notCovered, outcome, received, stateOf, type Bill, type Buyer, type Desk, type Entry, type Language, type State } from "./logic";
import { choices, readyMade, suggested, type Letter } from "./messages";
import { Habits } from "./parts";
import { answerFor, draftFrom, SAMPLE_REPLY, type Draft } from "./replies";
import { edit, store } from "./store";

type Advice = { words: string; language: Language };

export function BillPanel({ bill, buyer, desk, firmName, tab, writing, showToast }: { bill: Bill; buyer: Buyer; desk: Desk; firmName: string; tab: "bills" | "today"; /** A phone shows the letter on a page of its own. */ writing: boolean; showToast: (text: string, undo?: () => void) => void }) {
  const [open, setOpen] = useState<"edit" | "payment" | "reply" | null>(null);
  const [advice, setAdvice] = useState<Advice | null>(null);
  const today = todayInIndia();
  const state = stateOf(bill, desk.firm, today);
  const added = interest(bill, desk.firm, today);
  const settle = (kind: Entry["kind"]) => edit(bill.id, (b) => ({ log: b.log.map((e) => (e.kind === kind && !e.closed ? { ...e, closed: today } : e)) }));
  const undo = () => { store.set(desk); setAdvice(null); };
  const here = `#${tab}/${bill.id}`;
  const settled = state.kind === "settled";
  /** Something only the owner can answer comes before the next message. */
  const decide = state.kind === "problem" || state.kind === "check";
  const letter: Letter = { bill, buyer, firm: desk.firm, state, from: firmName, today };

  return (
    <article className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <div className={`grid min-w-0 gap-5 ${writing ? "max-lg:hidden" : ""}`}>
        <section aria-labelledby="buyer" className="card overflow-hidden max-lg:-mx-4 max-lg:-mt-4 max-lg:rounded-none max-lg:border-x-0 max-lg:border-t-0">
          <header className="flex items-center gap-2 px-4 py-3">
            <a href={tab === "today" ? "#" : "#bills"} aria-label={tab === "today" ? "Back to today" : "Back to all bills"} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-md hover:bg-ink/10 lg:hidden"><ArrowLeft aria-hidden className="size-5" /></a>
            <div className="min-w-0"><h2 id="buyer" className="title text-xl leading-tight break-words">{buyer.name}</h2><p className="text-sm text-quiet"><Habits {...habits(desk, buyer.id, today)} /></p></div>
          </header>
          <p className="border-y border-line bg-(--paper) px-4 py-3 text-center text-xl font-semibold">{settled ? `${inr(bill.amount)} paid in full` : `${inr(state.owed)} unpaid`}</p>
          <div className="px-4 py-5">
            <Story bill={bill} state={state} today={today} remove={(e) => { edit(bill.id, (b) => ({ log: b.log.filter((x) => x.id !== e.id) })); showToast("Removed from the history", undo); }} />
            {!settled && <p className="mt-5 flex gap-3 rounded-(--radius) border border-line bg-(--paper) p-3"><ClipboardCheck aria-hidden className="size-6 shrink-0 text-accent" /><span><strong className="block font-semibold">Next step</strong>{decide ? state.reason : state.kind === "promised" ? `Wait. ${state.reason}.` : `Send a ${choices(state)[0].toLowerCase()} message to ${buyer.contact}.`}</span></p>}
            {decide ? (
              <MainAction>
                <div className="mt-3 flex gap-2">
                  {state.kind === "problem" ? <button type="button" className="btn btn-primary min-h-12 flex-1 text-base" onClick={() => { settle("problem"); showToast("Problem marked as settled", undo); }}><Check aria-hidden className="size-5" />Problem is settled</button> : (
                    <>
                      <button type="button" className="btn btn-outline min-h-12 flex-1 px-2" onClick={() => { settle("paid"); showToast("Marked as not in the bank", undo); }}>Not in the bank</button>
                      <button type="button" className="btn btn-primary min-h-12 flex-1 px-2" onClick={() => setOpen("payment")}><IndianRupee aria-hidden className="size-4" />Money received</button>
                    </>
                  )}
                </div>
              </MainAction>
            ) : !settled && <div className="lg:hidden"><MainAction><a href={`${here}/write`} className="btn btn-gold min-h-12 w-full text-base"><Mail aria-hidden className="size-5" />Write to {buyer.contact}</a></MainAction></div>}
            {decide && <a href={`${here}/write`} className="btn btn-outline mt-3 w-full lg:hidden">Write to {buyer.contact}</a>}
          </div>
        </section>

        <section aria-labelledby="about" className="card p-4">
          <h2 id="about" className="title text-lg">About this bill</h2>
          <p className="mt-1">{state.due.on ? `Last day to pay: ${state.due.why}` : state.due.why}</p>
          {added > 0 && <p className="mt-1"><strong className="font-semibold">About {inr(added)} in legal interest so far.</strong> <span className="text-quiet">This is an estimate. Check it with your CA or lawyer.</span></p>}
          {notCovered(desk.firm, bill) && <p className="mt-1 text-quiet">No legal interest is shown. {notCovered(desk.firm, bill)}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {!settled && state.kind !== "check" && <button type="button" className="btn btn-outline px-3" onClick={() => setOpen("payment")}><IndianRupee aria-hidden className="size-4" />Money received</button>}
            <a className="btn btn-outline px-3" href={`#claim/${bill.id}`}><FileText aria-hidden className="size-4" />Claim file</a>
            <button type="button" className="btn btn-outline px-3" onClick={() => setOpen("edit")}><Pencil aria-hidden className="size-4" />Edit</button>
          </div>
        </section>
      </div>

      {!settled && (
        <section aria-labelledby="talk" className={`card min-w-0 p-4 max-lg:border-0 max-lg:bg-transparent max-lg:p-0 ${writing ? "" : "max-lg:hidden"}`}>
          <header className="flex items-center gap-1"><a href={here} aria-label="Back to the bill" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-md hover:bg-ink/10 lg:hidden"><ArrowLeft aria-hidden className="size-5" /></a><h2 id="talk" className="title text-xl leading-tight break-words">Message to {buyer.contact}</h2></header>
          <Composer key={`${bill.log.at(-1)?.id}-${state.kind}-${state.late}-${state.owed}-${buyer.language}`} letter={letter} advice={advice} replied={() => setOpen("reply")} sent={(what) => { edit(bill.id, (b) => ({ log: [...b.log, entry(b, today, "sent", { text: what })] })); setAdvice(null); if (writing) window.location.hash = here; showToast("Marked as sent", undo); }} />
        </section>
      )}
      {open === "edit" && <BillForm desk={desk} bill={bill} close={() => setOpen(null)} saved={() => { setOpen(null); showToast("Bill saved", undo); }} />}
      {open === "payment" && <PaymentForm bill={bill} close={() => setOpen(null)} saved={(amount) => { setOpen(null); setAdvice(null); showToast(`${inr(amount)} recorded`, undo); }} />}
      {open === "reply" && <Modal title={`What did ${buyer.contact} say?`} onClose={() => setOpen(null)}><Reply bill={bill} onSaved={(next) => { setOpen(null); setAdvice(next); showToast("Saved. The next message has changed to match.", undo); }} /></Modal>}
    </article>
  );
}

function Reply({ bill, onSaved }: { bill: Bill; onSaved: (advice: Advice | null) => void }) {
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");
  const [form, setForm] = useState<Draft | "blank" | null>(null);

  async function read() {
    setReading(true);
    setNote("");
    try {
      const response = await fetch("/api/replies", { method: "POST", body: JSON.stringify({ message }) });
      const answer = await response.json();
      if (!response.ok) return setNote(answer.error.replace("fill in the form below", "enter it by hand"));
      setForm(draftFrom(answer, message, todayInIndia()));
    } catch {
      setNote("The reply couldn't be read just now. Try again in a minute, or enter it by hand.");
    } finally {
      setReading(false);
    }
  }

  if (form)
    return (
      <>
        {form !== "blank" && <p className="mb-4 border-l-3 border-edge pl-3 break-words whitespace-pre-wrap text-quiet">{message}</p>}
        <ReplyForm
          bill={bill} draft={form === "blank" ? undefined : form} cancel={() => setForm(null)}
          saved={(kind) => onSaved(form === "blank" ? null : { words: answerFor(form, kind), language: form.language })}
        />
      </>
    );
  return (
    <>
      <label className="label">Paste what they wrote on WhatsApp<textarea className="field py-2" rows={4} maxLength={MAX_MESSAGE} value={message} readOnly={reading} aria-describedby="reply-privacy" placeholder="Friday tak bhej dunga…" onChange={(e) => setMessage(e.target.value)} /></label>
      <button type="button" className="btn btn-primary mt-3 min-h-12 w-full" disabled={reading || !message.trim()} onClick={read}>{reading ? "Reading the reply…" : "Read the reply"}</button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline px-2" disabled={reading} onClick={() => setMessage(SAMPLE_REPLY)}>Use a sample</button>
        <button type="button" className="btn btn-outline px-2" disabled={reading} onClick={() => setForm("blank")}>Enter it by hand</button>
      </div>
      <p id="reply-privacy" className="mt-3 text-sm text-quiet">Cloudflare&apos;s AI reads the reply, so use made-up details. This app doesn&apos;t store it.</p>
      <p role="status" className={note ? "mt-2 font-semibold" : ""}>{note}</p>
    </>
  );
}

function Composer({ letter, advice, replied, sent }: { letter: Letter; advice: Advice | null; replied: () => void; sent: (what: string) => void }) {
  const fromReply = advice && suggested(letter, advice.words, advice.language);
  const options = [...(fromReply ? (["Suggested"] as const) : []), ...choices(letter.state)];
  const [choice, setChoice] = useState(options[0]);
  const [language, setLanguage] = useState(letter.buyer.language);
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? (choice === "Suggested" ? fromReply ?? "" : readyMade(letter, choice, language));

  const buttons = (
    <div className="flex gap-2">
      <button type="button" className="btn btn-outline min-h-12 px-3" onClick={replied}><MessageSquareReply aria-hidden className="size-4 max-[23.5rem]:hidden" />They replied</button>
      {text.trim() && <a className="btn btn-gold min-h-12 flex-1 px-2" target="_blank" rel="noreferrer" href={whatsappLink(text, letter.buyer.phone)} onClick={() => sent(choice)}><MessageCircle aria-hidden className="size-4" />Send on WhatsApp</a>}
    </div>
  );

  return (
    <div className="mt-3">
      <p className="rounded-(--control-radius) border border-line bg-surface px-3 py-2"><span className="text-quiet">To </span>{letter.buyer.contact}, {letter.buyer.name}</p>
      {letter.state.kind === "promised" && <p className="mt-2 text-quiet">No reminder is needed until the promised date has passed.</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {options.length > 1 ? (
          <div role="group" aria-label="Kind of message" className="flex flex-wrap gap-1.5">
            {options.map((o) => <button key={o} type="button" aria-pressed={choice === o} onClick={() => { setChoice(o); setTyped(null); }} className="btn border-edge px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{o}</button>)}
          </div>
        ) : <span />}
        {choice !== "Suggested" && <select aria-label="Language" className="field mt-0! w-auto!" value={language} onChange={(e) => { setLanguage(e.target.value as Language); setTyped(null); }}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>}
      </div>
      <textarea aria-label="Message" className="field mt-2! border-line! bg-surface p-4! leading-relaxed shadow-sm" rows={11} maxLength={MAX_MESSAGE} value={text} onChange={(e) => setTyped(e.target.value)} />
      {choice === "Suggested" && <p className="mt-1 text-sm text-quiet">AI wrote the wording. The app added the bill number and amount.</p>}
      <MainAction><div className="lg:mt-3">{buttons}</div></MainAction>
    </div>
  );
}

const TITLES: Record<Entry["kind"], string> = { sent: "Message sent", promise: "Promised to pay", paid: "Said it is paid", problem: "Reported a problem", time: "Asked for more time", note: "Wrote back", payment: "Money received" };
export const newestFirst = (log: Entry[]) => log.toSorted((a, b) => b.on.localeCompare(a.on) || b.id - a.id);
const heading = (e: Entry) => [TITLES[e.kind], e.amount ? ` ${inr(e.amount)}` : "", e.by ? ` by ${formatDate(e.by)}` : ""].join("");
const ending = (e: Entry) => e.closed && `${e.kind === "problem" ? "Settled" : "Checked"} on ${formatDate(e.closed)}`;
export const describe = (e: Entry) => [heading(e), e.text ? `: ${e.text}` : "", e.closed ? `. ${ending(e)}` : ""].join("");

/** The bill from delivery to today, oldest first, with where it stands now at the end. */
function Story({ bill, state, today, remove }: { bill: Bill; state: State; today: string; remove: (e: Entry) => void }) {
  const overdue = state.late > 0 && state.owed > 0;
  const got = received(bill);
  const said = (e: Entry) => {
    const kept = e.kind === "promise" ? outcome(bill, e, today) : "waiting";
    return [e.kind === "sent" ? e.text && `${e.text} message` : e.text, kept === "broken" ? "Not kept" : kept === "kept" ? "Kept" : "", ending(e)].filter(Boolean).join(". ");
  };
  const rows = [
    { on: bill.delivered, title: `Bill ${bill.no} delivered`, text: inr(bill.amount), entry: undefined as Entry | undefined },
    ...newestFirst(bill.log).toReversed().map((e) => ({ on: e.on, title: heading(e), text: said(e), entry: e })),
    ...(state.due.on && state.due.on <= today ? [{ on: state.due.on, title: "Payment was due", text: "", entry: undefined }] : []),
  ].toSorted((a, b) => a.on.localeCompare(b.on));
  const row = "relative grid grid-cols-[5.25rem_1.25rem_minmax(0,1fr)_auto] gap-x-2";
  return (
    <ol aria-label="What happened">
      {rows.map(({ on, title, text, entry: e }) => (
        <li key={e?.id ?? title} className={`${row} pb-4`}>
          <span className="text-sm leading-6 text-quiet">{formatDate(on)}</span>
          <span aria-hidden className="relative"><span className="absolute top-3 -bottom-7 left-1/2 w-px bg-[#cdbd94]" /><span className="absolute top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-[#cdb377]" /></span>
          <span className="min-w-0"><strong className="block leading-6 font-semibold break-words">{title}</strong>{text && <span className="block break-words text-quiet">{text}</span>}</span>
          {e && <button type="button" aria-label={`Remove: ${describe(e)}`} className="-my-2 -mr-2 grid size-11 place-items-center rounded-md text-quiet hover:text-ink" onClick={() => remove(e)}><X aria-hidden className="size-4" /></button>}
        </li>
      ))}
      <li className={row}>
        <span className="text-sm leading-6 text-quiet">Today</span>
        <span aria-hidden className={`mx-auto mt-1 size-4 rounded-full ${overdue ? "bg-late" : "bg-good"}`} />
        <span className="min-w-0"><strong className={`block leading-6 font-semibold ${overdue ? "text-late" : ""}`}>{overdue ? `${count(state.late, "day")} late` : state.owed === 0 ? "Paid in full" : state.due.on ? `Due on ${formatDate(state.due.on)}` : "Waiting for the problem to be settled"}</strong><span className="text-quiet">{got ? `${inr(got)} received` : "No money received yet"}</span></span>
      </li>
    </ol>
  );
}
