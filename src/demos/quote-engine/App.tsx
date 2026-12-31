"use client";

import { Check, ClipboardPaste, FilePlus2, FileDown, MessageCircle, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Saira_Semi_Condensed } from "next/font/google";
import { useState, type InputHTMLAttributes } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs } from "@/shared/localStore";
import { DemoShell, EmptyState, Segmented, useToast } from "@/shared/ui/kit";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, MAX_MESSAGE, PRESETS, UNITS } from "./config";
import { quoteFromEnquiry, SAMPLE_ENQUIRY } from "./enquiry";
import { amount, blankQuote, isGstin, quoteMessage, sampleQuote, totals, validUntil, type Item, type Quote } from "./logic";
import { PartDrawing } from "./parts";
import "./theme.css";

const saira = Saira_Semi_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-saira" });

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

type Tab = "build" | "preview";

export default function QuoteEngine({ config = defaultConfig }: { config?: Brand }) {
  const quote = store.use();
  const [tab, setTab] = useState<Tab>("build");
  const [toast, showToast] = useToast();

  if (!quote) return <p className="p-8">Opening your quotation…</p>;

  const { total } = totals(quote);
  const change = (part: Partial<Quote>) => store.set({ ...quote, ...part });

  function ready(): boolean {
    if (quote!.items.some((item) => item.check)) {
      showToast("Check the marked items first.");
      return false;
    }
    if (total > 0) return true;
    showToast("Add an item with a quantity and rate first.");
    return false;
  }

  function download() {
    if (!ready()) return;
    // Browsers suggest the page title as the PDF's file name.
    const title = document.title;
    document.title = `${quote!.number} ${config.companyName}`;
    window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
    window.print();
  }

  function send() {
    if (!ready()) return;
    const phone = indianMobile(quote!.phone);
    if (quote!.phone.trim() && !phone) return showToast("Check the WhatsApp number. It needs 10 digits.");
    window.open(whatsappLink(quoteMessage(quote!, config.companyName), phone), "_blank", "noopener");
    showToast("WhatsApp message ready");
  }

  return (
    <DemoShell
      brand={config}
      trade="quote-engine"
      fonts={`${saira.variable} font-medium`}
      tagline="Quotation workbench"
      onSample={() => {
        store.reset();
        showToast("Sample data loaded");
      }}
      controls={
        <div className="w-full lg:hidden">
          <Segmented
            label="Quotation view" onDark value={tab} onChange={setTab}
            options={[{ value: "build", label: "1. Build Quote" }, { value: "preview", label: "2. Live Preview" }]}
          />
        </div>
      }
    >
      <h1 className="sr-only">Quotation {quote.number}</h1>
      <div className="grid gap-6 pb-36 sm:pb-24 lg:grid-cols-2 lg:items-start 2xl:grid-cols-[1.9fr_1fr] print:block print:p-0">
        <div className={`grid items-start gap-4 2xl:grid-cols-[1fr_1.4fr] print:hidden ${tab === "build" ? "" : "max-lg:hidden"}`}>
          <Enquiry sellerGstin={config.gstin} />
          <Builder quote={quote} change={change} clear={() => store.set(blankQuote(todayInIndia()))} />
        </div>
        <div className={`lg:sticky lg:top-4 print:static print:block ${tab === "preview" ? "" : "max-lg:hidden"}`}>
          <Sheet quote={quote} brand={config} />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface shadow-[0_-4px_16px_rgb(15_23_42/0.08)] print:hidden">
        <div className="mx-auto flex max-w-[120rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 lg:px-8">
          <p className="flex items-baseline gap-2 max-sm:w-full max-sm:justify-between">
            <span className="text-sm font-semibold">Grand total</span>
            <strong className="text-3xl font-extrabold tracking-tight">{inr(total)}</strong>
          </p>
          <div className="flex gap-2 max-sm:w-full">
            <button type="button" className="btn btn-outline max-sm:flex-1 max-sm:px-2" onClick={download}><FileDown aria-hidden className="size-4 max-sm:hidden" />Download PDF</button>
            <button type="button" className="btn btn-whatsapp max-sm:flex-1 max-sm:px-2" onClick={send}><MessageCircle aria-hidden className="size-4 max-sm:hidden" />Send on WhatsApp</button>
          </div>
        </div>
      </div>
      {toast}
    </DemoShell>
  );
}

function Field({ label, error, wide, ...input }: { label: string; error?: string; wide?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`label ${wide ? "col-span-full" : ""}`}>
      {label}
      <input {...input} aria-invalid={!!error} className="field" maxLength={80} />
      {error && <span className="mt-1 block font-medium text-late">{error}</span>}
    </label>
  );
}

function Enquiry({ sellerGstin }: { sellerGstin: string }) {
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");

  async function read() {
    setReading(true);
    setNote("");
    try {
      const response = await fetch("/api/enquiry", { method: "POST", body: JSON.stringify({ message }) });
      const answer = await response.json();
      if (!response.ok) return setNote(answer.error);
      const quote = quoteFromEnquiry(answer, message, todayInIndia(), sellerGstin);
      if (!quote) return setNote("No items were found in this message. You can fill in the form below.");
      store.set(quote);
      const marked = quote.items.filter((item) => item.check).length;
      setNote(`${quote.items.length} ${quote.items.length === 1 ? "item" : "items"} filled in${marked ? `, ${marked} to check` : ""}. Compare them with the message before you send.`);
    } catch {
      setNote("The message couldn't be read just now. Try again in a minute, or fill in the form below.");
    } finally {
      setReading(false);
    }
  }

  return (
    <section aria-labelledby="enquiry" className="card p-4 sm:p-5 2xl:col-span-2 2xl:row-start-1">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="enquiry" className="text-xl font-bold">Start from a message</h2>
        <button type="button" className="btn btn-outline" disabled={reading} onClick={() => setMessage(SAMPLE_ENQUIRY)}>Use a sample</button>
      </div>
      <label className="label">
        Paste the customer&apos;s enquiry
        <textarea
          className="field min-h-32" rows={5} maxLength={MAX_MESSAGE} value={message} readOnly={reading}
          aria-describedby="enquiry-privacy" onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <p id="enquiry-privacy" className="mt-2 text-sm text-quiet">The message is sent to Cloudflare&apos;s AI to be read, so use made-up details. It replaces the quotation below.</p>
      <button type="button" className="btn btn-primary mt-3 max-sm:w-full" disabled={reading || !message.trim()} onClick={read}>
        <ClipboardPaste aria-hidden className="size-4" />{reading ? "Reading the message…" : "Fill in the quotation"}
      </button>
      <p role="status" className={note ? "mt-3 font-semibold" : ""}>{note}</p>
    </section>
  );
}

function Builder({ quote, change, clear }: { quote: Quote; change: (part: Partial<Quote>) => void; clear: () => void }) {
  const add = (item: Omit<Item, "id">) =>
    change({ items: [...quote.items, { ...item, id: Math.max(0, ...quote.items.map((i) => i.id)) + 1 }] });
  const edit = (id: number, part: Partial<Item>) =>
    change({ items: quote.items.map((i) => (i.id === id ? { ...i, ...part } : i)) });
  const blank = { description: "", hsn: "", qty: "1", unit: UNITS[0], rate: "" };

  return (
    <>
      <section aria-labelledby="customer" className="card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="customer" className="text-xl font-bold">Customer</h2>
          <button type="button" className="btn btn-outline" onClick={clear}><FilePlus2 aria-hidden className="size-4" />New quote</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Client name" value={quote.client} onChange={(e) => change({ client: e.target.value })} />
          <Field label="Company name" value={quote.company} onChange={(e) => change({ company: e.target.value })} />
          <Field
            label="WhatsApp number (+91)" type="tel" inputMode="tel" placeholder="Leave blank to choose later" value={quote.phone}
            error={quote.phone.trim().length >= 10 && !indianMobile(quote.phone) ? "This isn't a 10-digit mobile number." : undefined}
            onChange={(e) => change({ phone: e.target.value })}
          />
          <Field
            label="GSTIN (optional)" value={quote.gstin} autoCapitalize="characters"
            error={quote.gstin.length >= 15 && !isGstin(quote.gstin) ? "This doesn't look like a GSTIN." : undefined}
            onChange={(e) => change({ gstin: e.target.value.toUpperCase().trim() })}
          />
        </div>
      </section>

      <section aria-labelledby="items" className="card min-w-0 p-4 sm:p-5 2xl:col-start-2 2xl:row-span-2 2xl:row-start-2">
        <h2 id="items" className="text-xl font-bold">Items</h2>
        <div role="group" aria-label="Quick add preset part" className="mt-2 mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESETS.map((preset) => (
            <button
              key={preset.description} type="button" onClick={() => add(preset)}
              className="grid min-w-0 content-between overflow-hidden rounded-(--control-radius) border border-line text-left text-sm font-semibold hover:border-brand"
            >
              <PartDrawing name={preset.description} className="drawing h-20 w-full p-2" />
              <span className="flex p-2 items-start gap-1 leading-tight"><Plus aria-hidden className="size-4 shrink-0" />{preset.description.split(",")[0]}</span>
            </button>
          ))}
        </div>
        {quote.items.length === 0 ? (
          <EmptyState text="No items yet. Tap a preset above, or add your own." action="Load Sample Data" onAction={() => store.reset()} />
        ) : (
          <ul className="grid gap-3">
            {quote.items.map((item, i) => (
              <li key={item.id} className="grid overflow-hidden rounded-(--control-radius) border border-line sm:grid-cols-[7.5rem_1fr]">
                <div className="drawing grid place-items-center p-3"><PartDrawing name={item.description} className="w-24 sm:w-full" /></div>
                <div className="min-w-0 p-3">
                <fieldset className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <legend className="sr-only">Item {i + 1}</legend>
                  <Field wide label="Description" value={item.description} onChange={(e) => edit(item.id, { description: e.target.value })} />
                  <Field label="HSN code" inputMode="numeric" value={item.hsn} onChange={(e) => edit(item.id, { hsn: e.target.value.replace(/\D/g, "").slice(0, 8) })} />
                  <Field label="Quantity" type="number" min="0" step="any" inputMode="decimal" value={item.qty} onChange={(e) => edit(item.id, { qty: e.target.value })} />
                  <label className="label">
                    Unit
                    <select className="field" value={item.unit} onChange={(e) => edit(item.id, { unit: e.target.value })}>
                      {UNITS.map((unit) => <option key={unit}>{unit}</option>)}
                    </select>
                  </label>
                  <Field label="Rate (₹)" type="number" min="0" step="any" inputMode="decimal" value={item.rate} onChange={(e) => edit(item.id, { rate: e.target.value })} />
                </fieldset>
                {item.check && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-(--control-radius) border border-amber-600 bg-amber-50 p-3">
                    <p className="flex min-w-0 flex-1 basis-48 gap-2 text-sm"><TriangleAlert aria-hidden className="size-5 shrink-0 text-amber-700" /><span><strong>Please check.</strong> {item.check}</span></p>
                    <button type="button" aria-label={`Item ${i + 1} is checked`} className="btn btn-outline" disabled={!amount(item)} onClick={() => edit(item.id, { check: "" })}>
                      <Check aria-hidden className="size-4" />Checked
                    </button>
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between">
                  <button
                    type="button" aria-label={`Remove item ${i + 1}`} className="btn px-3 text-late hover:bg-late/10"
                    onClick={() => change({ items: quote.items.filter((other) => other.id !== item.id) })}
                  >
                    <Trash2 aria-hidden className="size-4" />Remove
                  </button>
                  <p className="font-bold"><span className="mr-2 text-sm font-medium text-quiet">Amount</span>{inr(amount(item))}</p>
                </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => add(blank)}><Plus aria-hidden className="size-4" />Add item</button>
      </section>

      <section aria-labelledby="terms" className="card p-4 sm:p-5">
        <h2 id="terms" className="mb-3 text-xl font-bold">Tax and terms</h2>
        <Segmented
          label="GST type" value={quote.interState ? "inter" : "intra"} onChange={(v) => change({ interState: v === "inter" })}
          options={[{ value: "intra", label: "Same state" }, { value: "inter", label: "Other state" }]}
        />
        <p className="mt-2 text-sm text-quiet">{quote.interState ? "18% IGST" : "9% CGST + 9% SGST"}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Valid for (days)" type="number" min="1" max="365" inputMode="numeric" value={quote.validDays} onChange={(e) => change({ validDays: e.target.value })} />
          <Field label="Delivery time" value={quote.delivery} onChange={(e) => change({ delivery: e.target.value })} />
        </div>
      </section>
    </>
  );
}

function Sheet({ quote, brand }: { quote: Quote; brand: Brand }) {
  const { subtotal, taxes, total } = totals(quote);
  return (
    <article aria-label="Quotation preview" className="flex aspect-[1/1.414] flex-col border border-line bg-surface p-5 text-[0.8125rem] shadow-lg shadow-slate-900/10 sm:p-8 print:aspect-auto print:border-0 print:p-0 print:shadow-none">
      <header className="flex items-start justify-between gap-4 border-b-4 border-brand pb-4">
        <div className="min-w-0">
          <p className="text-lg leading-tight font-extrabold">{brand.companyName}</p>
          <p className="mt-1 text-quiet">GSTIN {brand.gstin}</p>
        </div>
        <div className="text-right">
          <p className="text-lg leading-tight font-extrabold text-brand">Quotation</p>
          <p className="mt-1 font-semibold">{quote.number}</p>
          <p className="text-quiet">{formatDate(quote.date)}</p>
        </div>
      </header>

      <div className="mt-4 break-words">
        <p className="text-quiet">Quotation for</p>
        <p className="font-bold">{quote.company || quote.client || "Your customer"}</p>
        {quote.company && quote.client && <p>{quote.client}</p>}
        {quote.gstin && <p className="text-quiet">GSTIN {quote.gstin}</p>}
      </div>

      <table className="mt-5 w-full table-fixed">
        <thead>
          <tr className="border-y border-edge bg-slate-100 text-left print:bg-transparent">
            <th className="w-[42%] p-2 font-bold">Item</th>
            <th className="py-2 text-right font-bold">Qty</th>
            <th className="py-2 pl-1 text-right font-bold">Rate</th>
            <th className="w-[24%] py-2 pr-2 text-right font-bold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {quote.items.map((item) => (
            <tr key={item.id} className="break-inside-avoid border-b border-line align-top">
              <td className="p-2 break-words">{item.description || "Item"}{item.hsn && <span className="block text-quiet">HSN {item.hsn}</span>}</td>
              <td className="py-2 text-right break-words">{item.qty || 0} {item.unit}</td>
              <td className="py-2 pl-1 text-right break-words">{inr(Number(item.rate) || 0)}</td>
              <td className="py-2 pr-2 text-right font-semibold break-words">{inr(amount(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-4 ml-auto grid w-full max-w-64 grid-cols-[1fr_auto] gap-y-1.5 pr-2">
        <dt className="text-quiet">Subtotal</dt><dd className="text-right">{inr(subtotal)}</dd>
        {taxes.map((tax) => [
          <dt key={tax.label} className="text-quiet">{tax.label}</dt>,
          <dd key={`${tax.label} amount`} className="text-right">{inr(tax.amount)}</dd>,
        ])}
        <dt className="mt-1 border-t-2 border-ink pt-2 text-base font-extrabold">Total</dt>
        <dd className="mt-1 border-t-2 border-ink pt-2 text-right text-base font-extrabold">{inr(total)}</dd>
      </dl>

      <footer className="mt-auto flex items-end justify-between gap-6 pt-8">
        <div className="min-w-0 break-words text-quiet">
          {quote.delivery && <p>Delivery: {quote.delivery}</p>}
          <p>Valid until {validUntil(quote)}</p>
        </div>
        <p className="shrink-0 border-t border-edge pt-1 text-quiet">Authorised signatory</p>
      </footer>
    </article>
  );
}
