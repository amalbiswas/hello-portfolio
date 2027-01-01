import { ArrowLeft, Check, CircleAlert, Download, Info, MessageCircle, Pencil, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { whatsappLink } from "@/shared/whatsapp";
import { askMessage, doubtsOf, FIELDS, holdUp, isoDate, LABELS, MONEY, money, toCsv, type Bill, type Field } from "./bills";
import { BILLS } from "./config";
import { periodLabel, type Client } from "./logic";
import { billsOf, changeBill, removeBill } from "./store";

/** Where the staff compare each bill with its photo. */
export function Desk({ client, clients, firm, showToast }: { client: Client; clients: Client[]; firm: string; showToast: (text: string, undo?: () => void) => void }) {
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
      <a href="#bills" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><ArrowLeft aria-hidden className="size-4" />All bills</a>
      <h1 className="text-2xl leading-tight lg:text-3xl">{client.name}</h1>
      <p className="mt-0.5 text-quiet">{periodLabel(client.period)}. {waiting.length} to check, {approved.length} approved.{files > 0 && ` ${files} ${files === 1 ? "file isn't" : "files aren't"} a photo, so read ${files === 1 ? "it" : "them"} by hand.`}</p>

      {waiting.length > 1 && (
        <div role="group" aria-label="Bills to check" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1">
          {waiting.map((b, i) => (
            <button key={b.id} type="button" aria-pressed={b.id === open.id} onClick={() => setOpenId(b.id)} className="btn btn-outline shrink-0 px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">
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

function Checker({ bill, client, all, firm, showToast }: { bill: Bill; client: Client; all: Bill[]; firm: string; showToast: (text: string, undo?: () => void) => void }) {
  // Typing stays here until the field is left, because saving includes every photo.
  const [draft, setDraft] = useState(bill);
  const [big, setBig] = useState(false);
  const [refused, setRefused] = useState("");
  const [removing, setRemoving] = useState(false);
  const now = { ...bill, fields: draft.fields, unsure: draft.unsure, note: draft.note, isBill: draft.isBill };
  const doubts = doubtsOf(now, client, all, todayInIndia());
  const unread = bill.state === "unread";
  // A field that was opened stays open, so it can't close while someone is typing in it.
  const [opened, setOpened] = useState<Field[]>([]);
  const typing = FIELDS.filter((f) => unread || opened.includes(f) || doubts.some((d) => d.field === f && !d.minor));
  const listed = FIELDS.filter((f) => !typing.includes(f));
  const toCheck = doubts.filter((d) => !d.minor).length;
  const general = doubts.find((d) => !d.field);
  const ask = unread ? "" : askMessage(client.name, firm, now, doubts, `${window.location.origin}${window.location.pathname}#upload/${client.id}`);

  const edit = (change: Partial<Bill>) => { setDraft({ ...draft, ...change }); setRefused(""); };
  const save = (change: Partial<Bill> = {}) => changeBill(bill.id, { fields: draft.fields, unsure: draft.unsure, note: draft.note, isBill: draft.isBill, ...change });
  const write = (field: Field, value: string) => {
    if (!opened.includes(field)) setOpened([...opened, field]);
    edit({ fields: { ...draft.fields, [field]: value }, unsure: draft.unsure.filter((f) => f !== field) });
  };

  function approve() {
    const why = holdUp(now, doubts);
    if (why) return setRefused(why);
    save({ state: "approved" });
    showToast(`Bill ${draft.fields.no} approved`, () => changeBill(bill.id, { state: bill.state }));
    window.scrollTo(0, 0);
  }

  return (
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="rounded-(--radius) bg-[linear-gradient(90deg,#9a6b42,#8a5d37_30%,#a0724a_55%,#865a35)] p-3 lg:p-6 max-lg:tall:sticky max-lg:tall:top-14 max-lg:tall:z-10 max-lg:shadow-md lg:sticky lg:top-18">
        {/* The box can be scrolled with the keyboard when the photo is enlarged. */}
        <div tabIndex={0} role="region" aria-label="Photo of the bill" className="max-h-[32dvh] overflow-auto rounded-(--control-radius) shadow-lg lg:max-h-[74dvh]">
          <button type="button" aria-label={big ? "Make the photo smaller" : "Enlarge the photo"} className={`block ${big ? "w-[200%] cursor-zoom-out" : "w-full cursor-zoom-in"}`} onClick={() => setBig(!big)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the photo is kept in the browser, not on a server */}
            <img src={bill.photo} alt={`Bill from ${draft.fields.seller || client.name}`} className="w-full" />
          </button>
        </div>
      </div>

      <form noValidate className="card overflow-clip px-4 pb-4 sm:px-6" onSubmit={(e) => { e.preventDefault(); approve(); }}>
        <h2 className="title -mx-4 border-b border-line bg-[#eef0ec] px-4 py-2.5 text-lg sm:-mx-6 sm:px-6">{unread ? "Type the details in" : toCheck ? `${toCheck} ${toCheck === 1 ? "thing" : "things"} to check` : "Compare with the photo"}</h2>
        <p className="mt-3 text-sm text-quiet">{unread ? "This photo hasn't been read. Tap it to enlarge." : "AI filled this in and can miss a mistake. Compare every line, and tap one to change it. Tap the photo to enlarge."}</p>
        {general && (
          <div className="mt-3 rounded-(--control-radius) border border-warn/40 bg-warn/10 p-3 text-sm">
            <p className="flex gap-2 font-semibold"><CircleAlert aria-hidden className="size-5 shrink-0 text-warn" />{general.why}</p>
            <button type="button" className="btn btn-outline mt-2" onClick={() => { edit({ isBill: true }); save({ isBill: true }); }}>It is a tax bill</button>
          </div>
        )}
        {typing.length > 0 && <div className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-2">
          {typing.map((field) => {
            const doubt = doubts.find((d) => d.field === field);
            const marked = doubt && !(unread && !draft.fields[field]);
            const wide = field === "seller";
            const id = `${bill.id}-${field}`;
            return (
              <div key={field} className={wide ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={id}>{LABELS[field]}</label>
                <input
                  id={id} className={`field ${marked && !doubt.minor ? "border-2 border-warn bg-warn/10" : ""}`}
                  type={field === "date" ? "date" : "text"} inputMode={MONEY.includes(field) ? "decimal" : undefined} autoComplete="off" maxLength={80}
                  value={field === "date" ? isoDate(draft.fields.date) : draft.fields[field]} aria-describedby={marked ? `${id}-why` : undefined}
                  onChange={(e) => write(field, field.endsWith("stin") ? e.target.value.toUpperCase() : e.target.value)} onBlur={() => save()}
                />
                {marked && (
                  <div id={`${id}-why`} className={`mt-1 flex flex-wrap items-center gap-x-2 text-sm ${doubt.minor ? "text-quiet" : "font-semibold text-warn"}`}>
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
        </div>}
        {listed.length > 0 && (
          <ul className="mt-3 grid grid-cols-6 border-t border-line">
            {listed.map((field) => {
              const value = draft.fields[field];
              const minor = doubts.find((d) => d.field === field);
              return (
                <li key={field} className={`border-b border-line ${MONEY.includes(field) && field !== "total" ? "col-span-2" : field === "no" || field === "date" ? "col-span-3" : "col-span-6"}`}>
                  <button
                    type="button" aria-label={`Change ${LABELS[field]}, ${value || "blank"}`} className="flex min-h-14 w-full items-center gap-2 py-2 pr-2 text-left leading-tight hover:bg-canvas"
                    onClick={() => { setOpened([...opened, field]); requestAnimationFrame(() => document.getElementById(`${bill.id}-${field}`)?.focus()); }}
                  >
                    <span className={`min-w-0 flex-1 font-semibold break-words ${field === "total" ? "text-xl" : ""}`}>
                      <span className="block text-sm font-normal text-quiet">{LABELS[field]}</span>
                      {!value ? <span className="font-normal text-quiet">Blank</span> : field === "date" && isoDate(value) ? formatDate(isoDate(value)) : MONEY.includes(field) && !Number.isNaN(money(value)) ? inr(money(value)) : value}
                      {minor && <span className="block text-sm font-normal text-quiet">{minor.why}</span>}
                    </span>
                    <Pencil aria-hidden className="size-3.5 shrink-0 text-quiet" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {(doubts.some((d) => !d.minor) || draft.note) && (
          <label className="label mt-4">
            Why this bill is fine, if a warning is wrong
            <input className="field" value={draft.note} maxLength={200} placeholder="For example, freight added by hand" onChange={(e) => edit({ note: e.target.value })} onBlur={() => save()} />
          </label>
        )}
        {ask && <p className="mt-4 border-l-3 border-line pl-3 text-sm break-words text-quiet"><span className="font-semibold text-ink">Message for the client: </span>{ask}</p>}
        <button type="button" className="btn mt-3 w-full text-late hover:bg-late/10" onClick={() => (removing ? removeBill(bill.id) : setRemoving(true))}>
          <Trash2 aria-hidden className="size-4" />{removing ? "Yes, remove it" : "Remove this photo"}
        </button>
        <MainAction>
          {refused && <p role="alert" className="mb-2 font-semibold text-late">{refused}</p>}
          <div className="flex gap-2">
            {ask && <a className="btn btn-whatsapp min-h-12 flex-1" target="_blank" rel="noreferrer" href={whatsappLink(ask)} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Ask client</a>}
            <button type="submit" className="btn btn-pass min-h-12 flex-1 text-base"><Check aria-hidden className="size-4" />Approve</button>
          </div>
        </MainAction>
      </form>
    </div>
  );
}
