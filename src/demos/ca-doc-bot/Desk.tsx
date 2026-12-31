import { ArrowLeft, Check, CircleAlert, Download, Info, MessageCircle, Trash2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { whatsappLink } from "@/shared/whatsapp";
import { askMessage, doubtsOf, FIELDS, holdUp, isoDate, LABELS, MONEY, money, toCsv, type Bill, type Field } from "./bills";
import { BILLS } from "./config";
import { periodLabel, type Client } from "./logic";
import { billsOf, changeBill, removeBill } from "./store";

/** Where the staff compare each bill with its photo. */
export function Desk({ client, clients, firm, showToast }: { client: Client; clients: Client[]; firm: string; showToast: (text: string) => void }) {
  const bills = client.uploads.flatMap((u) => u.bill ?? []);
  const files = client.uploads.filter((u) => u.doc === BILLS && !u.bill).length;
  const waiting = bills.filter((b) => b.state !== "approved");
  const approved = bills.filter((b) => b.state === "approved");
  const [openId, setOpenId] = useState("");
  const open = waiting.find((b) => b.id === openId) ?? waiting[0];

  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(approved)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${client.period}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("File downloaded. Open it in Excel.");
  }

  return (
    <>
      <a href="#" className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 hover:decoration-2"><ArrowLeft aria-hidden className="size-4" />Client register</a>
      <h1 className="mt-1 text-3xl leading-tight">{client.name}, purchase bills</h1>
      <p className="mt-1 text-quiet">{periodLabel(client.period)}. {waiting.length} to check, {approved.length} approved.{files > 0 && ` ${files} ${files === 1 ? "file isn't" : "files aren't"} a photo, so read ${files === 1 ? "it" : "them"} by hand.`}</p>

      {waiting.length > 1 && (
        <div role="group" aria-label="Bills to check" className="mt-4 flex flex-wrap gap-2">
          {waiting.map((b, i) => (
            <button key={b.id} type="button" aria-pressed={b.id === open.id} onClick={() => setOpenId(b.id)} className="btn btn-outline px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">
              {i + 1}. {b.fields.no || (b.state === "unread" ? "Not read" : "No number")}
            </button>
          ))}
        </div>
      )}
      {open ? <Checker key={open.id} bill={open} client={client} all={billsOf(clients, client.gstin)} firm={firm} showToast={showToast} />
        : <p className="card mt-4 px-6 py-8 text-center text-quiet">{bills.length ? "Every bill here is approved." : "No photos of purchase bills yet."}</p>}

      {approved.length > 0 && (
        <section aria-labelledby="approved" className="card mt-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="approved" className="title text-xl">Approved bills</h2>
            <button type="button" className="btn btn-primary" onClick={download}><Download aria-hidden className="size-4" />Download for Excel</button>
          </div>
          <ul className="mt-3">
            {approved.map(({ id, fields, note }) => (
              <li key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-t border-line py-2 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_7rem_8rem_auto]">
                <p className="min-w-0 break-words"><strong className="font-semibold">{fields.seller}</strong>{note && <span className="block text-sm text-quiet">{note}</span>}</p>
                <p className="min-w-0 text-sm break-words max-md:col-start-1">{fields.no}</p>
                <p className="text-sm text-quiet max-md:col-start-1">{formatDate(fields.date)}</p>
                <p className="font-semibold max-md:col-start-2 max-md:row-start-1 md:text-right">{inr(money(fields.total))}</p>
                <button type="button" className="btn px-3 underline underline-offset-4 max-md:col-start-2 max-md:row-span-2 max-md:row-start-2" onClick={() => { changeBill(id, { state: "read" }); setOpenId(id); }}>
                  <Undo2 aria-hidden className="size-4" />Reopen<span className="sr-only"> bill {fields.no}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Checker({ bill, client, all, firm, showToast }: { bill: Bill; client: Client; all: Bill[]; firm: string; showToast: (text: string) => void }) {
  // Typing stays here until the field is left, because saving includes every photo.
  const [draft, setDraft] = useState(bill);
  const [big, setBig] = useState(false);
  const [refused, setRefused] = useState("");
  const [removing, setRemoving] = useState(false);
  const now = { ...bill, fields: draft.fields, unsure: draft.unsure, note: draft.note, isBill: draft.isBill };
  const doubts = doubtsOf(now, client, all, todayInIndia());
  const unread = bill.state === "unread";
  const general = doubts.find((d) => !d.field);
  const ask = unread ? "" : askMessage(client.name, firm, now, doubts, `${window.location.origin}${window.location.pathname}#upload/${client.id}`);

  const edit = (change: Partial<Bill>) => { setDraft({ ...draft, ...change }); setRefused(""); };
  const save = (change: Partial<Bill> = {}) => changeBill(bill.id, { fields: draft.fields, unsure: draft.unsure, note: draft.note, isBill: draft.isBill, ...change });
  const write = (field: Field, value: string) => edit({ fields: { ...draft.fields, [field]: value }, unsure: draft.unsure.filter((f) => f !== field) });

  function approve() {
    const why = holdUp(now, doubts);
    if (why) return setRefused(why);
    save({ state: "approved" });
    showToast(`Bill ${draft.fields.no} approved`);
  }

  return (
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="card p-2 max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:shadow-md lg:sticky lg:top-4">
        {/* The box can be scrolled with the keyboard when the photo is enlarged. */}
        <div tabIndex={0} role="region" aria-label="Photo of the bill" className="max-h-[38dvh] overflow-auto rounded-(--control-radius) lg:max-h-[80dvh]">
          {/* eslint-disable-next-line @next/next/no-img-element -- the photo is kept in the browser, not on a server */}
          <img src={bill.photo} alt={`Bill from ${draft.fields.seller || client.name}`} className={big ? "w-[200%] max-w-none" : "w-full"} />
        </div>
        <button type="button" className="btn mt-1 px-3 underline underline-offset-4" onClick={() => setBig(!big)}>
          {big ? <><ZoomOut aria-hidden className="size-4" />Smaller</> : <><ZoomIn aria-hidden className="size-4" />Enlarge</>}
        </button>
      </div>

      <form noValidate className="card p-4 sm:p-6" onSubmit={(e) => { e.preventDefault(); approve(); }}>
        <h2 className="title text-xl">Compare with the photo</h2>
        <p className="mt-1 text-sm text-quiet">{unread ? "This photo hasn't been read. Type the details in." : "AI filled these in. Check every field, not only the marked ones."}</p>
        {general && (
          <div className="mt-3 rounded-(--control-radius) border border-amber-300 bg-amber-50 p-3 text-sm">
            <p className="flex gap-2 font-semibold"><CircleAlert aria-hidden className="size-5 shrink-0 text-amber-800" />{general.why}</p>
            <button type="button" className="btn btn-outline mt-2" onClick={() => { edit({ isBill: true }); save({ isBill: true }); }}>It is a tax bill</button>
          </div>
        )}
        <div className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-2">
          {FIELDS.map((field) => {
            const doubt = doubts.find((d) => d.field === field);
            const marked = doubt && !(unread && !draft.fields[field]);
            const wide = field === "seller";
            const id = `${bill.id}-${field}`;
            return (
              <div key={field} className={wide ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={id}>{LABELS[field]}</label>
                <input
                  id={id} className={`field ${marked && !doubt.minor ? "border-2 border-amber-600 bg-amber-50" : ""}`}
                  type={field === "date" ? "date" : "text"} inputMode={MONEY.includes(field) ? "decimal" : undefined} autoComplete="off" maxLength={80}
                  value={field === "date" ? isoDate(draft.fields.date) : draft.fields[field]} aria-describedby={marked ? `${id}-why` : undefined}
                  onChange={(e) => write(field, field.endsWith("stin") ? e.target.value.toUpperCase() : e.target.value)} onBlur={() => save()}
                />
                {marked && (
                  <div id={`${id}-why`} className={`mt-1 flex flex-wrap items-center gap-x-2 text-sm ${doubt.minor ? "text-quiet" : "font-semibold text-amber-900"}`}>
                    {doubt.minor ? <Info aria-hidden className="size-4 shrink-0" /> : <CircleAlert aria-hidden className="size-4 shrink-0" />}
                    <span className="min-w-0 flex-1">{doubt.why}</span>
                    {draft.unsure.includes(field) && draft.fields[field] && (
                      <button
                        type="button" className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4"
                        onClick={() => { const unsure = draft.unsure.filter((f) => f !== field); edit({ unsure }); save({ unsure }); }}
                      >
                        <Check aria-hidden className="size-4" />It matches<span className="sr-only">: {LABELS[field]}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {(doubts.some((d) => !d.minor) || draft.note) && (
          <label className="label mt-4">
            Why this bill is fine, if a warning is wrong
            <input className="field" value={draft.note} maxLength={200} placeholder="For example, freight added by hand" onChange={(e) => edit({ note: e.target.value })} onBlur={() => save()} />
          </label>
        )}
        {refused && <p role="alert" className="mt-4 font-semibold text-late">{refused}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary max-sm:w-full"><Check aria-hidden className="size-4" />Approve this bill</button>
          {ask && <a className="btn btn-whatsapp max-sm:w-full" target="_blank" rel="noreferrer" href={whatsappLink(ask)} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Ask the client</a>}
          <button type="button" className="btn text-late hover:bg-late/10 max-sm:w-full" onClick={() => (removing ? removeBill(bill.id) : setRemoving(true))}>
            <Trash2 aria-hidden className="size-4" />{removing ? "Yes, remove it" : "Remove this photo"}
          </button>
        </div>
        {ask && <p className="mt-3 border-l-3 border-line pl-3 text-sm break-words text-quiet">{ask}</p>}
      </form>
    </div>
  );
}
