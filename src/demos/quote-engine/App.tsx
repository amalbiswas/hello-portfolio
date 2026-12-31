"use client";

import { ClipboardPaste, FileDown, FilePlus2, MessageCircle } from "lucide-react";
import { Saira_Semi_Condensed } from "next/font/google";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { Modal, useToast } from "@/shared/ui/kit";
import { indianMobile, MAX_MESSAGE, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig } from "./config";
import { quoteFromEnquiry, SAMPLE_ENQUIRY } from "./enquiry";
import { AddItem, CustomerFields, ItemFields, TermsFields } from "./fields";
import { blankQuote, quoteMessage, sampleQuote, totals, type Item, type Quote } from "./logic";
import { Paper, type Part } from "./Paper";
import "./theme.css";

const saira = Saira_Semi_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-saira", preload: false });

const store = createLocalStore<Quote>(
  "quote-engine-demo",
  parseAs<Quote>({
    number: "string", date: (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)),
    client: "string", company: "string", phone: "string", gstin: "string", interState: "boolean",
    validDays: "string", delivery: "string",
    items: [{ id: "number", description: "string", hsn: "string", qty: "string", unit: "string", rate: "string", check: (v) => v === undefined || typeof v === "string" }],
  }),
  () => sampleQuote(todayInIndia()),
);

const goTo = (hash: string) => { window.location.hash = hash; };

/** Browsers suggest the page title as the PDF's file name. */
function printAs(name: string) {
  const title = document.title;
  document.title = name;
  window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
  window.print();
}

export default function QuoteEngine({ config = defaultConfig }: { config?: Brand }) {
  const quote = store.use();
  const sending = useHash() === "#send";
  const [open, setOpen] = useState<Part | "enquiry" | null>(null);
  const [message, setMessage] = useState("");
  const [toast, showToast] = useToast();

  if (!quote) return <p className="p-8">Opening your quotation…</p>;

  const { total } = totals(quote);
  const change = (part: Partial<Quote>) => store.update((q) => ({ ...q, ...part }));
  const editItem = (id: number, part: Partial<Item>) => store.update((q) => ({ ...q, items: q.items.map((i) => (i.id === id ? { ...i, ...part } : i)) }));
  const item = quote.items.find((i) => i.id === open);

  /** A laptop has every field beside the paper, so a tap goes there. A phone opens a sheet. */
  function edit(part: Part) {
    const field = document.getElementById(`edit-${part}`);
    if (field?.offsetParent) field.focus();
    else setOpen(part);
  }

  function add(part: Omit<Item, "id">) {
    const id = Math.max(0, ...quote!.items.map((i) => i.id)) + 1;
    change({ items: [...quote!.items, { ...part, id }] });
    setOpen(null);
    // After the new fields are on the page.
    setTimeout(() => edit(id));
  }

  function remove(gone: Item) {
    const at = quote!.items.indexOf(gone);
    change({ items: quote!.items.filter((i) => i !== gone) });
    setOpen(null);
    showToast("Item removed", () => store.update((q) => ({ ...q, items: q.items.toSpliced(at, 0, { ...gone, id: q.items.some((i) => i.id === gone.id) ? Math.max(...q.items.map((i) => i.id)) + 1 : gone.id }) })));
  }

  function close() {
    // Leaves no empty line behind when "Something else" was opened by mistake.
    if (item && !item.description.trim() && !item.rate) change({ items: quote!.items.filter((i) => i !== item) });
    setOpen(null);
  }

  /** Puts another quotation on the desk. The one it replaces can be brought back. */
  function replace(next: Quote, text: string) {
    let before = next;
    store.update((q) => { before = q; return next; });
    setOpen(null);
    showToast(text, () => store.set(before));
  }

  function ready(): boolean {
    if (quote!.items.some((i) => i.check)) showToast("Check the marked items first.");
    else if (total <= 0) showToast("Add an item with a quantity and rate first.");
    else return true;
    return false;
  }

  function download() {
    if (ready()) printAs(`${quote!.number} ${config.companyName}`);
  }

  function send() {
    if (!ready()) return;
    const phone = indianMobile(quote!.phone);
    if (quote!.phone.trim() && !phone) return showToast("Check the WhatsApp number. It needs 10 digits.");
    window.open(whatsappLink(quoteMessage(quote!, config.companyName), phone), "_blank", "noopener");
    showToast("WhatsApp message ready");
  }

  const buyer = quote.company.trim() || quote.client.trim();
  const sheets = { customer: "Customer", terms: "GST, delivery and validity", add: "Add an item", enquiry: "Paste an enquiry" };

  return (
    <AppShell
      brand={config} trade="quote-engine" fonts={`${saira.variable} font-medium`}
      other={sending ? { label: "Workshop", hash: "" } : { label: "Buyer", hash: "#send" }}
      onSample={() => { store.reset(); setMessage(""); goTo(""); showToast("Sample data loaded"); }}
    >
      {sending ? (
        <div className="mx-auto grid max-w-5xl items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8 print:block">
          <div className="lg:col-start-2 lg:row-start-1 print:hidden">
            <h1 className="text-2xl leading-tight break-words lg:text-3xl">Check it, then send</h1>
            <p className="mt-0.5 text-quiet">This is what {buyer || "your buyer"} will get. The WhatsApp message has the same items and total.</p>
            <MainAction>
              <div className="grid grid-cols-[2fr_3fr] gap-2 lg:mt-5 lg:grid-cols-1">
                <button type="button" className="btn btn-outline min-h-12 px-2" onClick={download}><FileDown aria-hidden className="size-4" />Save PDF</button>
                <button type="button" className="btn btn-whatsapp min-h-12 px-2 text-base" onClick={send}><MessageCircle aria-hidden className="size-5" />Send on WhatsApp</button>
              </div>
            </MainAction>
          </div>
          <Paper quote={quote} brand={config} />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 print:hidden">
            <div className="min-w-0">
              <h1 className="text-2xl leading-tight break-words lg:text-3xl">{buyer ? `Quotation for ${buyer}` : "New quotation"}</h1>
              <p className="mt-0.5 text-quiet lg:hidden">Tap any line to change it.</p>
              <p className="mt-0.5 text-quiet max-lg:hidden">Fill in the form, or click a line on the paper to go to it.</p>
            </div>
            <div className="flex gap-2 max-sm:w-full">
              <button type="button" className="btn btn-outline max-sm:flex-1 max-sm:px-2" onClick={() => setOpen("enquiry")}><ClipboardPaste aria-hidden className="size-4" />Paste an enquiry</button>
              <button type="button" className="btn btn-outline max-sm:px-3" onClick={() => replace(blankQuote(todayInIndia()), "New quotation started")}><FilePlus2 aria-hidden className="size-4" />New</button>
            </div>
          </div>
          <div className="mt-4 grid items-start gap-6 lg:grid-cols-2 lg:gap-8 2xl:grid-cols-[1.6fr_1fr] print:mt-0 print:block">
            <div className="grid items-start gap-4 max-lg:hidden 2xl:grid-cols-[1fr_1.3fr] print:hidden">
              <div className="grid gap-4">
                <section aria-labelledby="f-customer" className="card p-5"><h2 id="f-customer" className="title mb-3 text-xl">Customer</h2><CustomerFields id="edit-customer" quote={quote} change={change} /></section>
                <section aria-labelledby="f-terms" className="card p-5"><h2 id="f-terms" className="title mb-3 text-xl">GST, delivery and validity</h2><TermsFields id="edit-terms" quote={quote} change={change} /></section>
              </div>
              <section aria-labelledby="f-items" className="card p-5 max-2xl:row-start-1">
                <h2 id="f-items" className="title text-xl">Items</h2>
                <ul className="divide-y divide-line">{quote.items.map((i) => <li key={i.id} className="py-4"><ItemFields id={`edit-${i.id}`} item={i} change={(part) => editItem(i.id, part)} remove={() => remove(i)} /></li>)}</ul>
                <h3 className="mt-2 mb-2 font-bold">Add an item</h3><AddItem id="edit-add" add={add} />
              </section>
            </div>
            <div className="lg:sticky lg:top-18 print:static">
              <MainAction>
                <div className="flex items-center justify-between gap-4 lg:mb-4">
                  <p className="leading-tight"><span className="block text-sm text-quiet">Total with GST</span><strong className="text-2xl font-bold">{inr(total)}</strong></p>
                  <button type="button" className="btn btn-primary min-h-12 px-6 text-base" onClick={() => ready() && goTo("#send")}>Check and send</button>
                </div>
              </MainAction>
              <Paper quote={quote} brand={config} edit={edit} />
            </div>
          </div>
        </>
      )}

      {open !== null && (item || typeof open === "string") && (
        <Modal key={open} title={item ? "Item" : sheets[open as keyof typeof sheets]} onClose={close}>
          {open === "enquiry" && <Enquiry message={message} setMessage={setMessage} sellerGstin={config.gstin} replace={replace} />}
          {open === "customer" && <CustomerFields quote={quote} change={change} />}
          {open === "terms" && <TermsFields quote={quote} change={change} />}
          {open === "add" && <AddItem add={add} />}
          {item && <ItemFields item={item} change={(part) => editItem(item.id, part)} remove={() => remove(item)} />}
          {open !== "enquiry" && open !== "add" && <button type="button" className="btn btn-primary mt-4 min-h-12 w-full" onClick={close}>Done</button>}
        </Modal>
      )}
      {toast}
    </AppShell>
  );
}

function Enquiry({ message, setMessage, sellerGstin, replace }: { message: string; setMessage: (message: string) => void; sellerGstin: string; replace: (quote: Quote, text: string) => void }) {
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");

  async function read() {
    setReading(true);
    setNote("");
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body: JSON.stringify({ message }) });
      const answer = await response.json();
      if (!response.ok) return setNote(answer.error.replace("fill in the form below", "fill in the quotation by hand"));
      const quote = quoteFromEnquiry(answer, message, todayInIndia(), sellerGstin);
      if (!quote) return setNote("No items were found in this message. You can fill in the quotation by hand.");
      const marked = quote.items.filter((item) => item.check).length;
      replace(quote, `${quote.items.length} ${quote.items.length === 1 ? "item" : "items"} filled in${marked ? `, ${marked} to check` : ". Compare them with the message"}`);
    } catch {
      setNote("The message couldn't be read just now. Try again in a minute, or fill in the quotation by hand.");
    } finally {
      setReading(false);
    }
  }

  return (
    <>
      <label className="label">
        The customer&apos;s message
        <textarea className="field min-h-32 py-2" rows={6} maxLength={MAX_MESSAGE} value={message} readOnly={reading} aria-describedby="enquiry-privacy" onChange={(e) => setMessage(e.target.value)} />
      </label>
      <p id="enquiry-privacy" className="mt-2 text-sm text-quiet">Cloudflare&apos;s AI reads the message, so use made-up details. It fills in a new quotation.</p>
      <p role="status" className={note ? "mt-2 font-semibold" : ""}>{note}</p>
      <div className="mt-3 grid gap-2">
        <button type="button" className="btn btn-primary min-h-12" disabled={reading || !message.trim()} onClick={read}>{reading ? "Reading the message…" : "Fill in the quotation"}</button>
        <button type="button" className="btn btn-outline" disabled={reading} onClick={() => setMessage(SAMPLE_ENQUIRY)}>Use a sample message</button>
      </div>
    </>
  );
}
