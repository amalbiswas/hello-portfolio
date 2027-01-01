"use client";

import { ArrowLeft, Check, ChevronRight, FileDown, FileText, Hourglass, Inbox, MessageCircle, Pencil, Plus, TriangleAlert } from "lucide-react";
import { Saira_Semi_Condensed } from "next/font/google";
import { useState, type ReactNode } from "react";
import type { Brand } from "@/shared/brand";
import { inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { Modal, useToast } from "@/shared/ui/kit";
import { indianMobile, MAX_MESSAGE, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, SAMPLE_ENQUIRY } from "./config";
import { quoteFromEnquiry } from "./enquiry";
import { AddItem, CustomerFields, ItemFields, TermsFields } from "./fields";
import { amount, blankQuote, nextNumber, quoteMessage, sampleDesk, STATUSES, totals, type Desk, type Enquiry, type Item, type Job } from "./logic";
import { Paper } from "./Paper";
import "./theme.css";

const saira = Saira_Semi_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-saira", preload: false });

const text = "string";
const store = createLocalStore<Desk>(
  "quote-engine-desk",
  parseAs<Desk>({
    enquiries: [{ id: "number", from: text, about: text, message: text }],
    quotes: [{
      number: (v) => typeof v === "string" && /^QT-\d{4,}$/.test(v), date: (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)),
      client: text, company: text, phone: text, gstin: text, interState: "boolean", validDays: text, delivery: text, message: text,
      status: (v) => STATUSES.includes(v as Job["status"]),
      items: [{ id: "number", description: text, hsn: text, qty: text, unit: text, rate: text, check: (v) => v === undefined || typeof v === "string" }],
    }],
  }),
  () => sampleDesk(todayInIndia()),
);

const goTo = (hash: string) => { window.location.hash = hash; };
const change = (number: string, part: (quote: Job) => Partial<Job>) =>
  store.update((desk) => ({ ...desk, quotes: desk.quotes.map((q) => (q.number === number ? { ...q, ...part(q) } : q)) }));

/** Browsers suggest the page title as the PDF's file name. */
function printAs(name: string) {
  const title = document.title;
  document.title = name;
  window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
  window.print();
}

type Toast = (text: string, undo?: () => void) => void;
const buyerOf = (quote: Job) => quote.company.trim() || quote.client.trim();
const TONES: Record<Job["status"], string> = { Draft: "text-quiet", Sent: "text-warn", Approved: "text-good", "Change asked": "text-late" };
const SAYS: Record<Job["status"], string> = { Draft: "Not sent yet", Sent: "With the buyer", Approved: "Approved", "Change asked": "Change asked" };

export default function QuoteEngine({ config = defaultConfig }: { config?: Brand }) {
  const desk = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();

  if (!desk) return <p className="p-8">Opening your quotations…</p>;

  const quote = desk.quotes.find((q) => q.number === id) ?? (id ? undefined : desk.quotes[0]);
  const buying = view === "buyer";

  function addQuote(part: Partial<Job>) {
    const { enquiries, quotes } = store.now();
    const number = nextNumber(quotes);
    store.set({ enquiries: enquiries.filter((e) => e.message !== part.message), quotes: [{ ...blankQuote(todayInIndia()), status: "Draft", message: "", ...part, number }, ...quotes] });
    goTo(`quote/${number}`);
  }

  let screen: ReactNode;
  if (view === "enquiry") screen = <ReadEnquiry key={id} enquiry={desk.enquiries.find((e) => String(e.id) === id)} sellerGstin={config.gstin} add={addQuote} showToast={showToast} />;
  else if (view && !quote) screen = <><h1 className="text-2xl">This quotation isn&apos;t in the demo</h1><a href="#" className="btn btn-primary mt-4">Back to all quotations</a></>;
  else if (buying) screen = <Buyer quote={quote!} config={config} showToast={showToast} />;
  else if (view === "send") screen = <Send quote={quote!} config={config} showToast={showToast} />;
  else if (view === "quote") screen = <Builder key={quote!.number} quote={quote!} config={config} showToast={showToast} />;
  else screen = <Home desk={desk} start={() => addQuote({})} />;

  return (
    <AppShell
      name="QuotePounce" brand={config} trade="quote-engine" fonts={`${saira.variable} font-medium`}
      other={buying ? { label: "Workshop", hash: "" } : quote && { label: "Buyer", hash: `#buyer/${quote.number}` }}
      onSample={() => { store.reset(); goTo(""); showToast("Sample data loaded"); }}
    >
      {screen}
      {toast}
    </AppShell>
  );
}

function Home({ desk, start }: { desk: Desk; start: () => void }) {
  const count = (status: Job["status"]) => desk.quotes.filter((q) => q.status === status).length;
  const figures = [["New enquiries", desk.enquiries.length], ["With buyers", count("Sent")], ["Approved", count("Approved")]];
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="sr-only">Enquiries and quotations</h1>
      <dl className="-mx-4 -mt-4 grid grid-cols-3 divide-x divide-line border-b border-line bg-surface py-3 text-center lg:mx-0 lg:mt-0 lg:rounded-(--radius) lg:border lg:py-5">
        {figures.map(([name, number]) => <div key={name} className="flex flex-col-reverse"><dt className="text-sm text-quiet">{name}</dt><dd className="display text-3xl leading-tight lg:text-4xl">{number}</dd></div>)}
      </dl>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <section aria-labelledby="new">
          <h2 id="new" className="title text-lg">New enquiries</h2>
          <ul className="mt-2 grid gap-3">
            {desk.enquiries.map((e) => (
              <li key={e.id} className="card flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0"><h3 className="text-lg leading-tight font-bold break-words">{e.from}</h3><p className="text-quiet">{e.about}</p></div>
                <a href={`#enquiry/${e.id}`} className="btn btn-primary shrink-0 px-3" aria-label={`Make a quote for ${e.from}`}>Make a quote</a>
              </li>
            ))}
            {!desk.enquiries.length && <li className="flex items-center gap-2 text-quiet"><Inbox aria-hidden className="size-5" />Every enquiry has a quotation.</li>}
            <li><a href="#enquiry/new" className="btn btn-outline w-full">Paste another enquiry</a></li>
          </ul>
        </section>
        <section aria-labelledby="recent">
          <h2 id="recent" className="title text-lg">Recent quotations</h2>
          <ul className="mt-2 grid gap-3">
            {desk.quotes.map((q) => (
              <li key={q.number}>
                <a href={`#${q.status === "Draft" || q.status === "Change asked" ? "quote" : "send"}/${q.number}`} className="card flex items-start justify-between gap-3 p-3.5 hover:border-edge">
                  <span className="min-w-0"><strong className="block text-lg leading-tight font-bold">{q.number}</strong><span className="block break-words text-quiet">{buyerOf(q) || "No customer yet"}</span></span>
                  <span className="grid shrink-0 justify-items-end gap-1"><strong className="text-lg leading-tight font-bold">{inr(totals(q).total)}</strong><Status quote={q} /></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <MainAction><button type="button" className="btn min-h-12 w-full border-brand text-base hover:bg-brand/15 lg:mx-auto lg:flex lg:w-96" onClick={start}><Plus aria-hidden className="size-5 text-brand" />New quotation</button></MainAction>
    </div>
  );
}

function Status({ quote }: { quote: Job }) {
  return <span className={`chip ${TONES[quote.status]}`}>{quote.status === "Approved" ? <Check aria-hidden className="size-4" /> : quote.status === "Sent" && <Hourglass aria-hidden className="size-3.5" />}{SAYS[quote.status]}</span>;
}

const Back = ({ to = "", label }: { to?: string; label: string }) => <a href={`#${to}`} className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10 print:hidden"><ArrowLeft aria-hidden className="size-4" />{label}</a>;

/** A message in a box with a coloured strip on top, as it was pasted. */
function MessageBox({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-(--radius) border border-edge bg-surface"><p className="border-b border-edge bg-[#23457a] px-4 py-2 font-semibold">The customer&apos;s message</p>{children}</div>;
}

function ReadEnquiry({ enquiry, sellerGstin, add, showToast }: { enquiry?: Enquiry; sellerGstin: string; add: (part: Partial<Job>) => void; showToast: Toast }) {
  const [message, setMessage] = useState(enquiry?.message ?? "");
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
      add({ ...quote, message });
      showToast(`${quote.items.length} ${quote.items.length === 1 ? "item" : "items"} filled in${marked ? `, ${marked} to check` : ". Compare them with the message"}`);
    } catch {
      setNote("The message couldn't be read just now. Try again in a minute, or fill in the quotation by hand.");
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Back label="All enquiries" />
      <h1 className="mb-4 text-2xl leading-tight lg:text-3xl">{enquiry ? `Enquiry from ${enquiry.from}` : "Paste an enquiry"}</h1>
      <MessageBox>
        <textarea aria-label="The customer's message" className="block w-full bg-transparent p-4 text-lg leading-relaxed" rows={8} maxLength={MAX_MESSAGE} value={message} readOnly={reading} aria-describedby="privacy" onChange={(e) => setMessage(e.target.value)} />
      </MessageBox>
      <p id="privacy" className="mt-2 text-sm text-quiet">Cloudflare&apos;s AI reads the message, so use made-up details. It picks out the items. The rates come from your saved parts.</p>
      <p role="status" className={note ? "mt-3 font-semibold text-warn" : ""}>{note}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline" disabled={reading} onClick={() => setMessage(SAMPLE_ENQUIRY)}>Use a sample</button>
        <button type="button" className="btn btn-outline" disabled={reading} onClick={() => add({ company: enquiry?.from ?? "", message })}>Fill in by hand</button>
      </div>
      <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={reading || !message.trim()} onClick={read}>{reading ? "Reading the message…" : "Pick out the items"}</button></MainAction>
    </div>
  );
}

type PageProps = { quote: Job; config: Brand; showToast: Toast };

/** Each item is a card with a cyan edge. A laptop shows the finished paper beside them. */
function Builder({ quote, config, showToast }: PageProps) {
  const [open, setOpen] = useState<"customer" | "terms" | "add" | number | null>(null);
  const { total } = totals(quote);
  const set = (part: Partial<Job>) => change(quote.number, () => ({ ...part, status: "Draft" }));
  const item = quote.items.find((i) => i.id === open);
  const buyer = buyerOf(quote);

  function add(part: Omit<Item, "id">) {
    const id = Math.max(0, ...quote.items.map((i) => i.id)) + 1;
    set({ items: [...quote.items, { ...part, id }] });
    setOpen(part.description ? null : id);
  }

  function remove(gone: Item) {
    const at = quote.items.indexOf(gone);
    set({ items: quote.items.filter((i) => i !== gone) });
    setOpen(null);
    showToast("Item removed", () => change(quote.number, (q) => ({ items: q.items.toSpliced(at, 0, { ...gone, id: q.items.some((i) => i.id === gone.id) ? Math.max(...q.items.map((i) => i.id)) + 1 : gone.id }) })));
  }

  function close() {
    // Leaves no empty line behind when "Something else" was opened by mistake.
    if (item && !item.description.trim() && !item.rate) set({ items: quote.items.filter((i) => i !== item) });
    setOpen(null);
  }

  const wrong = quote.items.some((i) => i.check) ? "Check the marked items first." : total <= 0 ? "Add an item with a quantity and rate first." : "";

  return (
    <div className="mx-auto grid max-w-[90rem] items-start gap-8 lg:grid-cols-2">
      <div className="min-w-0">
        <Back label="All quotations" />
        <h1 className="text-2xl leading-tight break-words lg:text-3xl">{quote.number}{buyer && ` for ${buyer}`}</h1>
        {quote.status === "Change asked" && <p className="mt-1 font-semibold text-late">The buyer asked for a change. Send it again once it is right.</p>}
        {quote.message && <div className="mt-4"><MessageBox><p className="max-h-40 overflow-y-auto px-4 py-3 whitespace-pre-line">{quote.message}</p></MessageBox></div>}

        <h2 className="title mt-5 text-lg">Items</h2>
        <ul className="mt-2 grid gap-3">
          {quote.items.map((i) => (
            <li key={i.id}>
              <button type="button" aria-label={`Change ${i.description || "item"}`} onClick={() => setOpen(i.id)} className={`w-full rounded-(--radius) border border-l-8 bg-surface p-3.5 text-left hover:border-edge ${i.check ? "border-warn/60 border-l-warn" : "border-line border-l-brand"}`}>
                <span className="flex items-start justify-between gap-3 text-lg leading-tight font-bold"><span className="min-w-0 break-words">{i.description || "Item"}</span><span className="shrink-0">{inr(amount(i))}</span></span>
                <span className="mt-1 flex items-center justify-between gap-3 text-quiet"><span>{i.qty || 0} {i.unit} at {inr(Number(i.rate) || 0)}</span><Pencil aria-hidden className="size-4 shrink-0" /></span>
                {i.check && <span className="mt-1 flex gap-1.5 text-sm font-semibold text-warn"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />Please check this item</span>}
              </button>
            </li>
          ))}
          <li><button type="button" className="btn w-full border-dashed border-edge hover:bg-brand/10" onClick={() => setOpen("add")}><Plus aria-hidden className="size-5 text-brand" />Add an item</button></li>
        </ul>

        <dl className="card mt-4 divide-y divide-line">
          {([["customer", "Customer", buyer || "Add the customer"], ["terms", "GST", quote.interState ? "18% IGST" : "9% CGST and 9% SGST"], ["terms", "Delivery", quote.delivery || "Add the delivery time"]] as const).map(([part, name, value]) => (
            <div key={name} className="grid grid-cols-[5rem_1fr] items-center gap-3 px-3.5 py-2"><dt className="text-quiet">{name}</dt><dd><button type="button" aria-label={`Change ${name}`} className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-(--control-radius) border border-edge px-3 text-left break-words hover:border-ink" onClick={() => setOpen(part)}>{value}<ChevronRight aria-hidden className="size-4 shrink-0 text-quiet" /></button></dd></div>
          ))}
        </dl>
        <MainAction>
          <div className="flex items-center justify-between gap-4 lg:mt-2">
            <p className="shrink-0 leading-tight"><span className="block text-sm text-quiet">Total with GST</span><strong className="text-xl font-bold">{inr(total)}</strong></p>
            <button type="button" className="btn btn-primary min-h-12 px-4 text-base" onClick={() => (wrong ? showToast(wrong) : goTo(`send/${quote.number}`))}><FileText aria-hidden className="size-5" />Make the quotation</button>
          </div>
        </MainAction>
      </div>
      <div className="lg:sticky lg:top-20 max-lg:hidden"><Paper quote={quote} brand={config} /></div>

      {open !== null && (item || typeof open === "string") && (
        <Modal key={open} title={item ? "Item" : open === "customer" ? "Customer" : open === "terms" ? "GST, delivery and validity" : "Add an item"} onClose={close}>
          {open === "customer" && <CustomerFields quote={quote} change={set} />}
          {open === "terms" && <TermsFields quote={quote} change={set} />}
          {open === "add" && <AddItem add={add} />}
          {item && <ItemFields item={item} change={(part) => set({ items: quote.items.map((i) => (i.id === item.id ? { ...i, ...part } : i)) })} remove={() => remove(item)} />}
          {open !== "add" && <button type="button" className="btn btn-primary mt-4 min-h-12 w-full" onClick={close}>Done</button>}
        </Modal>
      )}
    </div>
  );
}

function Send({ quote, config, showToast }: PageProps) {
  function send() {
    const phone = indianMobile(quote.phone);
    if (quote.phone.trim() && !phone) return showToast("Check the WhatsApp number. It needs 10 digits.");
    window.open(whatsappLink(quoteMessage(quote, config.companyName), phone), "_blank", "noopener");
    if (quote.status !== "Approved") change(quote.number, () => ({ status: "Sent" }));
    showToast("WhatsApp message ready");
  }
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8 print:block">
      <div className="lg:col-start-2 lg:row-start-1 print:hidden">
        <Back to={`quote/${quote.number}`} label="Change it" />
        <h1 className="text-2xl leading-tight break-words lg:text-3xl">Ready for {buyerOf(quote) || "your buyer"}</h1>
        <p className="mt-2"><Status quote={quote} /></p>
        <MainAction>
          <div className="grid grid-cols-[2fr_3fr] gap-2 lg:mt-5 lg:grid-cols-1">
            <button type="button" className="btn btn-outline min-h-12 px-2" onClick={() => printAs(`${quote.number} ${config.companyName}`)}><FileDown aria-hidden className="size-4" />Save PDF</button>
            <button type="button" className="btn btn-whatsapp min-h-12 px-2 text-base" onClick={send}><MessageCircle aria-hidden className="size-5" />Send on WhatsApp</button>
          </div>
        </MainAction>
      </div>
      <Paper quote={quote} brand={config} alone />
    </div>
  );
}

function Buyer({ quote, config, showToast }: PageProps) {
  const answer = (status: Job["status"], words: string) => {
    const before = quote.status;
    change(quote.number, () => ({ status }));
    showToast(words, () => change(quote.number, () => ({ status: before })));
  };
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="sr-only">Quotation {quote.number} from {config.companyName}</h1>
      <Paper quote={quote} brand={config} alone />
      {quote.status === "Approved" ? <p className="mt-4 flex items-center justify-center gap-2 rounded-(--radius) border border-good bg-good/10 p-4 text-lg font-bold text-good print:hidden"><Check aria-hidden className="size-6" />You approved this order</p>
        : <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => answer("Approved", "Order approved. The workshop can see it")}><Check aria-hidden className="size-5" />Accept and approve the order</button></MainAction>}
      <div className="mt-3 grid grid-cols-2 gap-2 print:hidden">
        <button type="button" className="btn btn-outline" onClick={() => printAs(`${quote.number} ${config.companyName}`)}><FileDown aria-hidden className="size-4" />Save PDF</button>
        <button type="button" className="btn btn-outline" disabled={quote.status === "Change asked"} onClick={() => answer("Change asked", "The workshop can see that you want a change")}><Pencil aria-hidden className="size-4" />{quote.status === "Change asked" ? "Change asked" : "Ask for a change"}</button>
      </div>
      <p className="mt-3 text-center text-sm text-quiet print:hidden">In this demo, your answer shows only on this device.</p>
    </div>
  );
}
