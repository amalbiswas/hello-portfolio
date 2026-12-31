"use client";

import { ArrowLeft, Check, FileText, IndianRupee, MessageCircle, MessageSquareReply, Pencil, X } from "lucide-react";
import { useState } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { Modal } from "@/shared/ui/kit";
import { MAX_MESSAGE, whatsappLink } from "@/shared/whatsapp";
import { LANGUAGES } from "./config";
import { BillForm, PaymentForm, ReplyForm } from "./forms";
import { entry, habits, interest, notCovered, stateOf, type Bill, type Buyer, type Desk, type Entry, type Language } from "./logic";
import { choices, readyMade, suggested, type Letter } from "./messages";
import { Habits, Timeline } from "./parts";
import { answerFor, draftFrom, SAMPLE_REPLY, type Draft } from "./replies";
import { edit, store } from "./store";

type Advice = { words: string; language: Language };

export function BillPanel({ bill, buyer, desk, firmName, back, showToast }: { bill: Bill; buyer: Buyer; desk: Desk; firmName: string; back: string; showToast: (text: string, undo?: () => void) => void }) {
  const [open, setOpen] = useState<"edit" | "payment" | "reply" | null>(null);
  const [advice, setAdvice] = useState<Advice | null>(null);
  const today = todayInIndia();
  const state = stateOf(bill, desk.firm, today);
  const added = interest(bill, desk.firm, today);
  const settle = (kind: Entry["kind"]) => edit(bill.id, (b) => ({ log: b.log.map((e) => (e.kind === kind && !e.closed ? { ...e, closed: today } : e)) }));
  const undo = () => { store.set(desk); setAdvice(null); };
  const settled = state.kind === "settled";
  /** Something only the owner can answer comes before the next message. */
  const decide = state.kind === "problem" || state.kind === "check";
  const letter: Letter = { bill, buyer, firm: desk.firm, state, from: firmName, today };

  return (
    <article className="grid max-w-3xl grid-cols-1 gap-5">
      <header>
        <a href={back} className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10 lg:hidden"><ArrowLeft aria-hidden className="size-4" />{back === "#" ? "Today" : "All bills"}</a>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="title text-2xl leading-tight break-words">{buyer.name}</h2>
            <p className="text-quiet">Bill {bill.no}, {inr(bill.amount)}</p>
          </div>
          <p className="shrink-0 text-right"><strong className="display block text-2xl leading-tight">{inr(state.owed)}</strong><span className="text-quiet">unpaid</span></p>
        </div>
        <p className={`mt-2 text-lg font-semibold ${state.kind === "broken" ? "text-late" : ""}`}>{state.reason}</p>
        {decide && (
          <MainAction>
            <div className="flex gap-2">
              {state.kind === "problem" ? <button type="button" className="btn btn-primary min-h-12 flex-1 text-base" onClick={() => { settle("problem"); showToast("Problem marked as settled", undo); }}><Check aria-hidden className="size-5" />Problem is settled</button> : (
                <>
                  <button type="button" className="btn btn-outline min-h-12 flex-1 px-2" onClick={() => { settle("paid"); showToast("Marked as not in the bank", undo); }}>Not in the bank</button>
                  <button type="button" className="btn btn-primary min-h-12 flex-1 px-2" onClick={() => setOpen("payment")}><IndianRupee aria-hidden className="size-4" />Money received</button>
                </>
              )}
            </div>
          </MainAction>
        )}
        <div className="mt-4"><Timeline full bill={bill} state={state} today={today} /></div>
      </header>

      <section aria-labelledby="talk" className="card p-4 sm:p-5">
        <h2 id="talk" className="title text-xl">What was said</h2>
        <Thread bill={bill} remove={(e) => { edit(bill.id, (b) => ({ log: b.log.filter((x) => x.id !== e.id) })); showToast("Removed from the history", undo); }} />
        {!settled && <Composer key={`${bill.log.at(-1)?.id}-${state.kind}-${state.late}-${state.owed}-${buyer.language}`} letter={letter} advice={advice} main={!decide} replied={() => setOpen("reply")} sent={(what) => { edit(bill.id, (b) => ({ log: [...b.log, entry(b, today, "sent", { text: what })] })); setAdvice(null); showToast("Marked as sent", undo); }} />}
      </section>

      <section aria-labelledby="about" className="card p-4 sm:p-5">
        <h2 id="about" className="title text-xl">About this bill</h2>
        <p className="mt-2">{state.due.on ? `Last day to pay: ${state.due.why}` : state.due.why}</p>
        {added > 0 && <p className="mt-1"><strong className="font-semibold">About {inr(added)} in legal interest so far.</strong> <span className="text-quiet">This is an estimate. Check it with your CA or lawyer.</span></p>}
        {notCovered(desk.firm, bill) && <p className="mt-1 text-quiet">No legal interest is shown. {notCovered(desk.firm, bill)}</p>}
        <p className="mt-1 text-quiet"><Habits {...habits(desk, buyer.id, today)} /></p>
        <div className="mt-4 flex flex-wrap gap-2">
          {!settled && state.kind !== "check" && <button type="button" className="btn btn-outline" onClick={() => setOpen("payment")}><IndianRupee aria-hidden className="size-4" />Money received</button>}
          <a className="btn btn-outline" href={`#claim/${bill.id}`}><FileText aria-hidden className="size-4" />Claim file</a>
          <button type="button" className="btn btn-outline" onClick={() => setOpen("edit")}><Pencil aria-hidden className="size-4" />Edit</button>
        </div>
      </section>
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

function Composer({ letter, advice, main, replied, sent }: { letter: Letter; advice: Advice | null; main: boolean; replied: () => void; sent: (what: string) => void }) {
  const fromReply = advice && suggested(letter, advice.words, advice.language);
  const options = [...(fromReply ? (["Suggested"] as const) : []), ...choices(letter.state)];
  const [choice, setChoice] = useState(options[0]);
  const [language, setLanguage] = useState(letter.buyer.language);
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? (choice === "Suggested" ? fromReply ?? "" : readyMade(letter, choice, language));

  const buttons = (
    <div className="flex gap-2">
      <button type="button" className="btn btn-outline min-h-12 px-3" onClick={replied}><MessageSquareReply aria-hidden className="size-4 max-[23.5rem]:hidden" />They replied</button>
      {text.trim() && <a className="btn btn-whatsapp min-h-12 flex-1 px-2" target="_blank" rel="noreferrer" href={whatsappLink(text, letter.buyer.phone)} onClick={() => sent(choice)}><MessageCircle aria-hidden className="size-4" />Send on WhatsApp</a>}
    </div>
  );

  return (
    <div className="mt-4 border-t border-line pt-4">
      <label htmlFor="next" className="font-semibold">Next message to {letter.buyer.contact}</label>
      {letter.state.kind === "promised" && <p className="text-quiet">No reminder is needed until the promised date has passed.</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {options.length > 1 ? (
          <div role="group" aria-label="Kind of message" className="flex flex-wrap gap-1.5">
            {options.map((o) => <button key={o} type="button" aria-pressed={choice === o} onClick={() => { setChoice(o); setTyped(null); }} className="btn border-edge px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{o}</button>)}
          </div>
        ) : <span />}
        {choice !== "Suggested" && <select aria-label="Language" className="field mt-0! w-auto!" value={language} onChange={(e) => { setLanguage(e.target.value as Language); setTyped(null); }}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>}
      </div>
      <textarea id="next" className="field mt-2! rounded-xl rounded-br-none bg-[#f3ede6] py-2.5 leading-relaxed" rows={7} maxLength={MAX_MESSAGE} value={text} onChange={(e) => setTyped(e.target.value)} />
      {choice === "Suggested" && <p className="mt-1 text-sm text-quiet">AI wrote the wording. The app added the bill number and amount.</p>}
      {main ? <MainAction>{buttons}</MainAction> : <div className="mt-3">{buttons}</div>}
    </div>
  );
}

const TITLES: Record<Entry["kind"], string> = { sent: "Message sent", promise: "Promised to pay", paid: "Said it is paid", problem: "Reported a problem", time: "Asked for more time", note: "Wrote back", payment: "Money received" };
export const newestFirst = (log: Entry[]) => log.toSorted((a, b) => b.on.localeCompare(a.on) || b.id - a.id);
const heading = (e: Entry) => [TITLES[e.kind], e.amount ? ` ${inr(e.amount)}` : "", e.by ? ` by ${formatDate(e.by)}` : ""].join("");
const ending = (e: Entry) => e.closed && `${e.kind === "problem" ? "Settled" : "Checked"} on ${formatDate(e.closed)}`;
export const describe = (e: Entry) => [heading(e), e.text ? `: ${e.text}` : "", e.closed ? `. ${ending(e)}` : ""].join("");

/** The history as a conversation: the owner's messages on the right, the buyer's on the left, money in the middle. */
function Thread({ bill, remove }: { bill: Bill; remove: (e: Entry) => void }) {
  if (!bill.log.length) return <p className="mt-2 text-quiet">Nothing sent or heard yet.</p>;
  return (
    <ol className="mt-3 grid gap-3">
      {newestFirst(bill.log).toReversed().map((e) => {
        const ours = e.kind === "sent";
        const money = e.kind === "payment";
        return (
          <li key={e.id} className={`flex max-w-[92%] items-start rounded-xl py-2 pl-3 ${ours ? "justify-self-end rounded-br-none bg-[#f3ede6]" : money ? "justify-self-center border border-line" : "justify-self-start rounded-bl-none bg-[#eef0f2]"}`}>
            <div className="min-w-0">
              {!ours && !money && e.text && <p className="break-words">{e.text}</p>}
              <p className={ours || money || !e.text ? "font-semibold" : "text-sm font-semibold"}>{ours ? describe(e) : !money && e.text ? `Read as: ${heading(e).toLowerCase()}` : heading(e)}</p>
              <p className="text-sm text-quiet">{formatDate(e.on)}{e.closed && `. ${ending(e)}`}</p>
            </div>
            <button type="button" aria-label={`Remove: ${describe(e)}`} className="-my-1 grid size-11 shrink-0 place-items-center rounded-md text-quiet hover:text-ink" onClick={() => remove(e)}><X aria-hidden className="size-4" /></button>
          </li>
        );
      })}
    </ol>
  );
}
