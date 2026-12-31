import { Pencil, Plus, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, inr } from "@/shared/format";
import { amount, totals, validUntil, type Quote } from "./logic";

/** What a tap on the paper opens: an item by its number, or one of these. */
export type Part = "customer" | "terms" | "add" | number;

/** The quotation as the buyer gets it. With `edit`, each part opens for changing. */
export function Paper({ quote, brand, edit }: { quote: Quote; brand: Brand; edit?: (part: Part) => void }) {
  const { subtotal, taxes, total } = totals(quote);
  const buyer = quote.company || quote.client;
  const tap = (part: Part, name: string, className: string, content: ReactNode) => edit
    ? <button type="button" aria-label={`Change ${name}`} onClick={() => edit(part)} className={`-mx-2 flex w-[calc(100%+1rem)] items-start gap-2 rounded-(--control-radius) px-2 py-2 text-left hover:bg-brand/5 ${className}`}><span className="min-w-0 flex-1">{content}</span><Pencil aria-hidden className="mt-0.5 size-4 shrink-0 text-brand print:hidden" /></button>
    : <div className={className}>{content}</div>;

  return (
    <article aria-label="Quotation" className={`flex flex-col border border-line bg-surface p-5 shadow-md shadow-slate-900/10 sm:p-8 print:aspect-auto print:border-0 print:p-0 print:text-[0.8125rem] print:shadow-none ${edit ? "lg:aspect-[1/1.414]" : "aspect-[1/1.414] text-[0.8125rem] sm:text-sm"}`}>
      <header className="flex items-start justify-between gap-4 border-b-4 border-brand pb-3">
        <div className="min-w-0">
          <p className="text-lg leading-tight font-bold">{brand.companyName}</p>
          <p className="mt-1 text-sm break-words text-quiet">GSTIN {brand.gstin}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg leading-tight font-bold text-brand">Quotation</p>
          <p className="mt-1 text-sm font-semibold">{quote.number}</p>
          <p className="text-sm text-quiet">{formatDate(quote.date)}</p>
        </div>
      </header>

      <div className="mt-3 break-words">
        {tap("customer", "the customer", "", <>
          <span className="block text-sm text-quiet">For</span>
          <strong className="block font-bold">{buyer || (edit ? "Add the customer" : "Your customer")}</strong>
          {quote.company && quote.client && <span className="block">{quote.client}</span>}
          {quote.gstin && <span className="block text-sm text-quiet">GSTIN {quote.gstin}</span>}
        </>)}
      </div>

      {edit ? (
        <ul className="mt-3 divide-y divide-line border-y border-edge">
          {quote.items.map((item, i) => (
            <li key={item.id}>
              {tap(item.id, `item ${i + 1}`, item.check ? "bg-amber-50" : "", <>
                <span className="flex items-start justify-between gap-3"><strong className="min-w-0 font-semibold break-words">{item.description || "Item"}</strong><strong className="shrink-0 font-bold">{inr(amount(item))}</strong></span>
                <span className="block text-sm text-quiet">{item.qty || 0} {item.unit} at {inr(Number(item.rate) || 0)}{item.hsn && `. HSN ${item.hsn}`}</span>
                {item.check && <span className="mt-1 flex gap-1.5 text-sm font-semibold text-amber-900 print:hidden"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />Please check this item</span>}
              </>)}
            </li>
          ))}
          <li className="print:hidden"><button type="button" onClick={() => edit("add")} className="-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-2 px-2 font-semibold text-brand hover:bg-brand/5"><Plus aria-hidden className="size-5" />Add an item</button></li>
        </ul>
      ) : (
        <table className="mt-4 w-full table-fixed">
          <thead>
            <tr className="border-y border-edge text-left">
              <th className="w-[42%] py-2 pr-2 font-bold">Item</th>
              <th className="py-2 text-right font-bold">Qty</th>
              <th className="py-2 pl-1 text-right font-bold">Rate</th>
              <th className="w-[24%] py-2 text-right font-bold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {quote.items.map((item) => (
              <tr key={item.id} className="break-inside-avoid border-b border-line align-top">
                <td className="py-2 pr-2 break-words">{item.description || "Item"}{item.hsn && <span className="block text-quiet">HSN {item.hsn}</span>}</td>
                <td className="py-2 text-right break-words">{item.qty || 0} {item.unit}</td>
                <td className="py-2 pl-1 text-right break-words">{inr(Number(item.rate) || 0)}</td>
                <td className="py-2 text-right font-semibold break-words">{inr(amount(item))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <dl className={`mt-3 grid grid-cols-[1fr_auto] gap-y-1 ${edit ? "pr-6" : "ml-auto w-full max-w-64"}`}>
        <dt className="text-quiet">Taxable</dt><dd className="text-right">{inr(subtotal)}</dd>
        {taxes.map((tax) => [<dt key={tax.label} className="text-quiet">{tax.label}</dt>, <dd key={`${tax.label} amount`} className="text-right">{inr(tax.amount)}</dd>])}
        <dt className="mt-1 border-t-2 border-ink pt-2 text-lg font-bold">Total</dt><dd className="mt-1 border-t-2 border-ink pt-2 text-right text-lg font-bold">{inr(total)}</dd>
      </dl>

      <footer className={`mt-auto pt-5 ${edit ? "" : "flex items-end justify-between gap-6"}`}>
        {tap("terms", "GST, delivery and validity", "min-w-0 break-words text-quiet", <>
          {edit && <span className="block text-sm font-semibold text-ink">GST, delivery and validity</span>}
          {quote.delivery && <span className="block">Delivery: {quote.delivery}</span>}
          <span className="block">Valid until {validUntil(quote)}</span>
        </>)}
        {!edit && <p className="shrink-0 border-t border-edge pt-1 text-quiet">Authorised signatory</p>}
      </footer>
    </article>
  );
}
