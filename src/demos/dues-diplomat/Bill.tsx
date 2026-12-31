"use client";

import { ArrowLeft, FileText, IndianRupee, MessageCircle, Pencil, X } from "lucide-react";
import { useState } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { MAX_MESSAGE, whatsappLink } from "@/shared/whatsapp";
import { LANGUAGES } from "./config";
import { BillForm, PaymentForm, ReplyForm } from "./forms";
import { entry, habits, interest, notCovered, stateOf, type Bill, type Buyer, type Desk, type Entry, type Language } from "./logic";
import { choices, readyMade, suggested, type Letter } from "./messages";
import { Habits, Timeline } from "./parts";
import { answerFor, draftFrom, SAMPLE_REPLY, type Draft } from "./replies";
import { edit } from "./store";

type Advice = { words: string; language: Language };

export function BillPanel({ bill, buyer, desk, firmName, back, showToast }: { bill: Bill; buyer: Buyer; desk: Desk; firmName: string; back: string; showToast: (text: string) => void }) {
  const [open, setOpen] = useState<"edit" | "payment" | null>(null);
  const [advice, setAdvice] = useState<Advice | null>(null);
  const today = todayInIndia();
  const state = stateOf(bill, desk.firm, today);
  const added = interest(bill, desk.firm, today);
  const settle = (kind: Entry["kind"]) => edit(bill.id, (b) => ({ log: b.log.map((e) => (e.kind === kind && !e.closed ? { ...e, closed: today } : e)) }));
  const letter: Letter = { bill, buyer, firm: desk.firm, state, from: firmName, today };

  return (
    <article className="grid gap-5">
      <a href={back} className="btn btn-outline justify-self-start lg:hidden"><ArrowLeft aria-hidden className="size-4" />Back</a>
      <section className="card p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <h2 className="title text-2xl break-words sm:text-3xl">{buyer.name}</h2>
            <p className="text-quiet">Bill {bill.no}, {inr(bill.amount)}</p>
          </div>
          <p className="sm:text-right"><strong className="display block text-2xl sm:text-3xl">{inr(state.owed)}</strong><span className="text-quiet">unpaid</span></p>
        </div>
        <p className={`mt-3 text-lg font-semibold ${state.kind === "broken" ? "text-late" : ""}`}>{state.reason}</p>
        <div className="mt-4"><Timeline full bill={bill} state={state} today={today} /></div>
        <p className="mt-4 text-quiet">{state.due.on ? `Last day to pay: ${state.due.why}` : state.due.why}</p>
        {added > 0 && <p className="mt-1"><strong className="font-semibold">About {inr(added)} in legal interest so far.</strong> <span className="text-quiet">This is an estimate. Check it with your CA or lawyer.</span></p>}
        {notCovered(desk.firm, bill) && <p className="mt-1 text-quiet">No legal interest is shown. {notCovered(desk.firm, bill)}</p>}
        <p className="mt-1 text-quiet"><Habits {...habits(desk, buyer.id, today)} /></p>
        <div className="mt-4 flex flex-wrap gap-2">
          {state.kind === "problem" && <button type="button" className="btn btn-primary" onClick={() => { settle("problem"); showToast("Problem marked as settled"); }}>Problem is settled</button>}
          {state.kind !== "settled" && <button type="button" className={`btn ${state.kind === "check" ? "btn-primary" : "btn-outline"}`} onClick={() => setOpen("payment")}><IndianRupee aria-hidden className="size-4" />Money received</button>}
          {state.kind === "check" && <button type="button" className="btn btn-outline" onClick={() => { settle("paid"); showToast("Marked as not in the bank"); }}>Not in the bank</button>}
          <a className="btn btn-outline" href={`#claim/${bill.id}`}><FileText aria-hidden className="size-4" />Claim file</a>
          <button type="button" className="btn btn-outline" onClick={() => setOpen("edit")}><Pencil aria-hidden className="size-4" />Edit</button>
        </div>
      </section>

      {state.kind !== "settled" && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <Reply bill={bill} onSaved={(next) => { setAdvice(next); showToast("Saved. The next message has changed to match."); }} />
          <Composer key={`${bill.log.at(-1)?.id}-${state.kind}-${state.late}-${state.owed}-${buyer.language}`} letter={letter} advice={advice} sent={(what) => { edit(bill.id, (b) => ({ log: [...b.log, entry(b, today, "sent", { text: what })] })); setAdvice(null); showToast("Marked as sent. Remove it from the history if you didn't send it."); }} />
        </div>
      )}
      <History bill={bill} />
      {open === "edit" && <BillForm desk={desk} bill={bill} close={() => setOpen(null)} saved={() => { setOpen(null); showToast("Bill saved"); }} />}
      {open === "payment" && <PaymentForm bill={bill} close={() => setOpen(null)} saved={(amount) => { setOpen(null); setAdvice(null); showToast(`${inr(amount)} recorded`); }} />}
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

  return (
    <section aria-labelledby="reply" className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="reply" className="title text-xl">Their reply</h2>{!form && <button type="button" className="btn btn-outline px-3" disabled={reading} onClick={() => setMessage(SAMPLE_REPLY)}>Use a sample</button>}</div>
      {form ? (
        <div className="mt-3">
          {form !== "blank" && <p className="mb-4 border-l-3 border-accent pl-3 break-words whitespace-pre-wrap text-quiet">{message}</p>}
          <ReplyForm
            bill={bill} draft={form === "blank" ? undefined : form} cancel={() => setForm(null)}
            saved={(kind) => { setForm(null); setMessage(""); onSaved(form === "blank" ? null : { words: answerFor(form, kind), language: form.language }); }}
          />
        </div>
      ) : (
        <>
          <label className="label mt-3">Paste what they wrote on WhatsApp<textarea className="field py-2" rows={4} maxLength={MAX_MESSAGE} value={message} readOnly={reading} aria-describedby="reply-privacy" placeholder="Friday tak bhej dunga…" onChange={(e) => setMessage(e.target.value)} /></label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={reading || !message.trim()} onClick={read}>{reading ? "Reading the reply…" : "Read the reply"}</button>
            <button type="button" className="btn btn-outline" disabled={reading} onClick={() => setForm("blank")}>Enter it by hand</button>
          </div>
          <p id="reply-privacy" className="mt-2 text-sm text-quiet">Cloudflare&apos;s AI reads the reply, so use made-up details. This app doesn&apos;t store it.</p>
          <p role="status" className={note ? "mt-2 font-semibold" : ""}>{note}</p>
        </>
      )}
    </section>
  );
}

function Composer({ letter, advice, sent }: { letter: Letter; advice: Advice | null; sent: (what: string) => void }) {
  const fromReply = advice && suggested(letter, advice.words, advice.language);
  const options = [...(fromReply ? (["Suggested"] as const) : []), ...choices(letter.state)];
  const [choice, setChoice] = useState(options[0]);
  const [language, setLanguage] = useState(letter.buyer.language);
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? (choice === "Suggested" ? fromReply ?? "" : readyMade(letter, choice, language));
  const lastSent = letter.bill.log.findLast((e) => e.kind === "sent");

  return (
    <section aria-labelledby="next" className="card p-4 sm:p-6">
      <h2 id="next" className="title text-xl">Next message</h2>
      {letter.state.kind === "promised" && <p className="mt-1 text-quiet">No reminder is needed until the promised date has passed.</p>}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div role="group" aria-label="Kind of message" className="flex flex-wrap gap-2">
          {options.map((o) => <button key={o} type="button" aria-pressed={choice === o} onClick={() => { setChoice(o); setTyped(null); }} className="btn border-edge px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{o}</button>)}
        </div>
        {choice !== "Suggested" && <label className="label">Language<select className="field" value={language} onChange={(e) => { setLanguage(e.target.value as Language); setTyped(null); }}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></label>}
      </div>
      <label className="label mt-3">Message to {letter.buyer.contact}<textarea className="field py-2 leading-relaxed" rows={7} maxLength={MAX_MESSAGE} value={text} onChange={(e) => setTyped(e.target.value)} /></label>
      {choice === "Suggested" && <p className="mt-1 text-sm text-quiet">AI wrote the wording. The app added the bill number and amount.</p>}
      {text.trim() && <a className="btn btn-whatsapp mt-3 min-h-12 w-full" target="_blank" rel="noreferrer" href={whatsappLink(text, letter.buyer.phone)} onClick={() => sent(choice)}><MessageCircle aria-hidden className="size-4" />Open in WhatsApp</a>}
      {lastSent && <p className="mt-2 text-sm text-quiet">Last message sent on {formatDate(lastSent.on)}.</p>}
    </section>
  );
}

const TITLES: Record<Entry["kind"], string> = { sent: "Message sent", promise: "Promised to pay", paid: "Said it is paid", problem: "Reported a problem", time: "Asked for more time", note: "Wrote back", payment: "Money received" };
export const newestFirst = (log: Entry[]) => log.toSorted((a, b) => b.on.localeCompare(a.on) || b.id - a.id);
export const describe = (e: Entry) =>
  [TITLES[e.kind], e.amount ? ` ${inr(e.amount)}` : "", e.by ? ` by ${formatDate(e.by)}` : "", e.text ? `: ${e.text}` : "", e.closed ? `. ${e.kind === "problem" ? "Settled" : "Checked"} on ${formatDate(e.closed)}` : ""].join("");

function History({ bill }: { bill: Bill }) {
  if (!bill.log.length) return null;
  return (
    <section aria-labelledby="history" className="card overflow-hidden">
      <h2 id="history" className="title px-4 pt-4 pb-2 text-xl sm:px-6">History</h2>
      <ul className="divide-y divide-line">
        {newestFirst(bill.log).map((e) => (
          <li key={e.id} className="grid grid-cols-[6rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-1 sm:px-6">
            <span className="text-sm text-quiet">{formatDate(e.on)}</span>
            <span className="break-words">{describe(e)}</span>
            <button type="button" aria-label={`Remove: ${describe(e)}`} className="grid size-11 place-items-center rounded-md text-quiet hover:bg-ink/10 hover:text-ink" onClick={() => edit(bill.id, (b) => ({ log: b.log.filter((x) => x.id !== e.id) }))}><X aria-hidden className="size-4" /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
