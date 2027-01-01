import type { Brand } from "@/shared/brand";
import { formatDate, inr } from "@/shared/format";
import { amount, totals, validUntil, type Quote } from "./logic";

/** The quotation as the buyer gets it, on squared paper. */
export function Paper({ quote, brand, alone = false }: { quote: Quote; brand: Brand; alone?: boolean }) {
  const { subtotal, taxes, total } = totals(quote);
  const buyer = quote.company || quote.client;
  const cell = "border border-edge bg-surface px-2 py-2";
  return (
    <article aria-label="Quotation" className={`paper p-4 text-ink sm:p-7 print:p-0 print:text-[0.8125rem] ${alone ? "alone" : ""}`}>
      <header className="mx-auto w-fit bg-surface px-4 pb-2 text-center">
        <p className="display text-2xl leading-tight">Quotation {quote.number}</p>
        <p className="text-sm text-quiet">Date {formatDate(quote.date)}, valid until {validUntil(quote)}</p>
      </header>

      <div className="grid grid-cols-2 border-y-2 border-edge bg-surface py-3 text-sm break-words">
        <div className="min-w-0 border-r border-edge pr-3">
          <h2 className="font-bold">From</h2>
          <p className="text-base font-semibold">{brand.companyName}</p>
          <p className="text-quiet">GSTIN {brand.gstin}</p>
        </div>
        <div className="min-w-0 pl-3">
          <h2 className="font-bold">Buyer</h2>
          <p className="text-base font-semibold">{buyer || "Your customer"}</p>
          {quote.company && quote.client && <p>{quote.client}</p>}
          {quote.gstin && <p className="text-quiet">GSTIN {quote.gstin}</p>}
          {quote.delivery && <p className="text-quiet">Delivery: {quote.delivery}</p>}
        </div>
      </div>

      <table className="mt-5 w-full table-fixed border-collapse text-sm max-[22rem]:text-xs">
        <thead>
          <tr className="text-left">
            <th className={`${cell} w-8 max-sm:hidden print:table-cell`}>#</th>
            <th className={cell}>Item</th>
            <th className={`${cell} w-16`}>Qty</th>
            <th className={`${cell} w-[21%] text-right`}>Rate</th>
            <th className={`${cell} w-[26%] text-right`}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {quote.items.map((item, i) => (
            <tr key={item.id} className="break-inside-avoid align-top">
              <td className={`${cell} max-sm:hidden print:table-cell`}>{i + 1}</td>
              <td className={`${cell} break-words`}>{item.description || "Item"}{item.hsn && <span className="block text-quiet">HSN {item.hsn}</span>}</td>
              <td className={`${cell} break-words`}>{item.qty || 0} {item.unit}</td>
              <td className={`${cell} text-right break-words`}>{inr(Number(item.rate) || 0)}</td>
              <td className={`${cell} text-right font-semibold break-words`}>{inr(amount(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="grid grid-cols-[1fr_max(26%,7rem)] text-right text-sm *:border-x *:border-b *:border-edge *:bg-surface *:px-2 *:py-2">
        <dt className="border-r-0!">Subtotal</dt><dd>{inr(subtotal)}</dd>
        {taxes.map((tax) => [<dt key={tax.label} className="border-r-0!">{tax.label}</dt>, <dd key={`${tax.label} amount`}>{inr(tax.amount)}</dd>])}
        <dt className="border-r-0! bg-[#e3edfa]! text-base font-bold">Total with GST</dt><dd className="bg-[#e3edfa]! text-base font-bold">{inr(total)}</dd>
      </dl>
      <p className="mt-8 ml-auto w-fit border-t border-edge bg-surface pt-1 text-sm text-quiet">Authorised signatory</p>
    </article>
  );
}
