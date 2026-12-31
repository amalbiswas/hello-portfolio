"use client";

import { TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addDays, inr, todayInIndia } from "@/shared/format";
import { Modal, Segmented } from "@/shared/ui/kit";
import { indianMobile } from "@/shared/whatsapp";
import { BANK_RATES, LANGUAGES, MAX_AMOUNT, REPLY_KINDS } from "./config";
import { balance, entry, nextId, type Bill, type Buyer, type Desk, type Firm, type Language } from "./logic";
import type { Draft, ReplyKind } from "./replies";
import { edit, store } from "./store";

const FILLED = { required: true, pattern: ".*\\S.*", title: "Please fill this in" };
const reader = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  return (name: string) => String(form.get(name) ?? "").trim();
};

function Money({ name, label, value = 0, max = MAX_AMOUNT, required = true }: { name: string; label: string; value?: number; max?: number; required?: boolean }) {
  return <label className="label">{label}<input className="field" name={name} type="number" inputMode="decimal" min="1" max={max} step="0.01" required={required} defaultValue={value || ""} /></label>;
}

const NEW: Omit<Buyer, "id"> = { name: "", contact: "", phone: "", language: "English" };

export function BillForm({ desk, bill, close, saved }: { desk: Desk; bill?: Bill; close: () => void; saved: (id: number) => void }) {
  const [buyerId, setBuyerId] = useState(bill?.buyerId ?? 0);
  const buyer = desk.buyers.find((b) => b.id === buyerId) ?? NEW;

  function save(event: FormEvent<HTMLFormElement>) {
    const read = reader(event);
    let id = bill?.id ?? 0;
    store.update((now) => {
      const buyerNo = buyerId || nextId(now.buyers);
      const facts = { id: buyerNo, name: read("name"), contact: read("contact"), phone: indianMobile(read("phone")), language: read("language") as Language };
      const buyers = buyerId ? now.buyers.map((b) => (b.id === buyerId ? facts : b)) : [...now.buyers, facts];
      const terms = { buyerId: buyerNo, no: read("no"), amount: Number(read("amount")), delivered: read("delivered"), days: Number(read("days")), written: read("written") === "yes", proof: read("proof") };
      id ||= nextId(now.bills);
      return { ...now, buyers, bills: bill ? now.bills.map((b) => (b.id === id ? { ...b, ...terms } : b)) : [...now.bills, { id, ...terms, log: [] }] };
    });
    saved(id);
  }

  return (
    <Modal title={bill ? "Edit bill" : "Add a bill"} onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        {!bill && <label className="label">Buyer<select className="field" value={buyerId} onChange={(e) => setBuyerId(Number(e.target.value))}><option value={0}>New buyer</option>{desk.buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}
        <div key={buyerId} className="grid gap-4">
          <label className="label">Buyer&apos;s firm (use a made-up one)<input className="field" name="name" maxLength={60} defaultValue={buyer.name} {...FILLED} /></label>
          <label className="label">Person you write to<input className="field" name="contact" maxLength={40} defaultValue={buyer.contact} {...FILLED} /></label>
          <label className="label">WhatsApp number, if you want it saved<input className="field" name="phone" type="tel" inputMode="tel" maxLength={16} defaultValue={buyer.phone} onChange={(e) => e.target.setCustomValidity(e.target.value.trim() && !indianMobile(e.target.value) ? "Enter a 10-digit mobile number, or leave this empty." : "")} /></label>
          <label className="label">Language for messages<select className="field" name="language" defaultValue={buyer.language}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></label>
        </div>
        <label className="label">Bill number<input className="field" name="no" maxLength={30} defaultValue={bill?.no} {...FILLED} /></label>
        <Money name="amount" label="Bill amount with GST (₹)" value={bill?.amount} />
        {/* The list of Bank Rates starts here, so older interest would be wrong. */}
        <label className="label">Delivered on<input className="field" name="delivered" type="date" required min={BANK_RATES[0][0]} max={todayInIndia()} defaultValue={bill?.delivered} /></label>
        <label className="label">Days to pay after delivery<input className="field" name="days" type="number" inputMode="numeric" min="0" max="365" required defaultValue={bill?.days ?? 30} /></label>
        <label className="label">Is that agreed in writing?<select className="field" name="written" defaultValue={bill?.written === false ? "no" : "yes"}><option value="yes">Yes, on a purchase order, contract or email</option><option value="no">No, only by word</option></select></label>
        <label className="label">Proof of delivery you have<input className="field" name="proof" maxLength={80} defaultValue={bill?.proof} placeholder="Signed challan 118" /></label>
        <button className="btn btn-primary min-h-12">Save bill</button>
      </form>
    </Modal>
  );
}

export function PaymentForm({ bill, close, saved }: { bill: Bill; close: () => void; saved: (amount: number) => void }) {
  const today = todayInIndia();
  function save(event: FormEvent<HTMLFormElement>) {
    const read = reader(event);
    const amount = Number(read("amount"));
    // Money in the bank also settles what the buyer said about having paid.
    edit(bill.id, (b) => ({ log: [...b.log.map((e) => (e.kind === "paid" && !e.closed ? { ...e, closed: today } : e)), entry(b, read("on"), "payment", { amount })] }));
    saved(amount);
  }
  return (
    <Modal title="Record money received" onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        <p className="text-quiet">Record it only after you see it in your bank. {inr(balance(bill))} is unpaid.</p>
        <Money name="amount" label="Amount received (₹)" value={balance(bill)} max={balance(bill)} />
        <label className="label">Received on<input className="field" name="on" type="date" required min={bill.delivered} max={today} defaultValue={today} /></label>
        <button className="btn btn-primary min-h-12">Save payment</button>
      </form>
    </Modal>
  );
}

const MEANING: Record<ReplyKind, string> = { promise: "Promised a date", paid: "Says it is paid", problem: "Reported a problem", time: "Asked for more time", unclear: "Something else" };

/** What the buyer said, for the owner to check. `draft` comes from a reply the AI has read. */
export function ReplyForm({ bill, draft, cancel, saved }: { bill: Bill; draft?: Draft; cancel: () => void; saved: (kind: ReplyKind) => void }) {
  const [kind, setKind] = useState<ReplyKind>(draft?.kind ?? "promise");
  const today = todayInIndia();
  function save(event: FormEvent<HTMLFormElement>) {
    const read = reader(event);
    edit(bill.id, (b) => ({ log: [...b.log, entry(b, today, kind === "unclear" ? "note" : kind, { text: read("text"), by: read("by"), amount: Number(read("amount")) })] }));
    saved(kind);
  }
  return (
    <form onSubmit={save} className="grid gap-4">
      {draft && draft.checks.length > 0 && <ul className="grid gap-1 rounded-md bg-amber-50 p-3 text-sm font-semibold text-amber-950">{draft.checks.map((c) => <li key={c} className="flex gap-2"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{c}</li>)}</ul>}
      <fieldset>
        <legend className="label">What did they say?</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {REPLY_KINDS.toSorted((a, b) => Number(b === "promise") - Number(a === "promise")).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="btn border-edge px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{MEANING[k]}</button>)}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {kind === "promise" && <label className="label">Date they promised<input className="field" name="by" type="date" required min={today} max={addDays(today, 365)} defaultValue={draft?.by} /></label>}
        {(kind === "promise" || kind === "paid") && <Money name="amount" label="Amount, if they named one (₹)" value={draft?.amount} required={false} />}
      </div>
      <label className="label">In short<input className="field" name="text" maxLength={120} defaultValue={draft?.text} required={kind === "problem"} /></label>
      <div className="flex flex-wrap gap-2"><button className="btn btn-primary">Save what they said</button><button type="button" className="btn btn-outline" onClick={cancel}>Cancel</button></div>
    </form>
  );
}

export function FirmForm({ firm, close, saved }: { firm: Firm; close: () => void; saved: () => void }) {
  const [small, setSmall] = useState(firm.small ? "yes" : "no");
  const [trader, setTrader] = useState(firm.trader ? "yes" : "no");
  const YES_NO = [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }];
  function save(event: FormEvent<HTMLFormElement>) {
    const udyamOn = reader(event)("udyamOn");
    store.update((desk) => ({ ...desk, firm: { small: small === "yes", trader: trader === "yes", udyamOn } }));
    saved();
  }
  return (
    <Modal title="Does the 45-day law cover you?" onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        <p className="text-quiet">Under the MSMED Act 2006, buyers must pay registered micro and small firms within 45 days at most, or owe interest.</p>
        <div><p className="label mb-1">Is your firm micro or small?</p><Segmented label="Micro or small firm" value={small} onChange={setSmall} options={YES_NO} /></div>
        <div><p className="label mb-1">Do you only buy and resell goods?</p><Segmented label="Only trading" value={trader} onChange={setTrader} options={YES_NO} /></div>
        <label className="label">Udyam registration date, if registered<input className="field" name="udyamOn" type="date" max={todayInIndia()} defaultValue={firm.udyamOn} /></label>
        <button className="btn btn-primary min-h-12">Save</button>
      </form>
    </Modal>
  );
}
