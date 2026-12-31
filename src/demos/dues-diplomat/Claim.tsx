import { ArrowLeft, Printer } from "lucide-react";
import type { ReactNode } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { describe, newestFirst } from "./Bill";
import { count, interest, legalRate, notCovered, received, stateOf, type Bill, type Buyer, type Firm } from "./logic";

/** One printable page with everything a CA or lawyer asks for first. */
export function ClaimFile({ bill, buyer, firm, brand }: { bill: Bill; buyer: Buyer; firm: Firm; brand: Brand }) {
  const today = todayInIndia();
  const state = stateOf(bill, firm, today);
  const added = interest(bill, firm, today);
  const outside = notCovered(firm, bill);
  const row = (name: string, value: ReactNode) => <div className="grid gap-x-6 border-b border-line py-2 print:py-1 sm:grid-cols-[14rem_minmax(0,1fr)] print:grid-cols-[14rem_minmax(0,1fr)]"><dt className="text-quiet">{name}</dt><dd className="font-semibold break-words">{value}</dd></div>;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap gap-2 print:hidden">
        <a href={`#bills/${bill.id}`} className="btn btn-outline"><ArrowLeft aria-hidden className="size-4" />Back to the bill</a>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer aria-hidden className="size-4" />Print or save as PDF</button>
      </div>
      <article className="card p-5 sm:p-8 print:border-0 print:p-0 print:text-sm">
        <h1 className="text-3xl leading-tight">Claim file for bill {bill.no}</h1>
        <p className="mt-1 text-quiet">Prepared on {formatDate(today)}. Not a legal document.</p>
        <dl className="mt-5 border-t border-line">
          {row("Supplier", <>{brand.companyName}, GSTIN {brand.gstin}</>)}
          {row("Udyam registration", firm.udyamOn ? `Since ${formatDate(firm.udyamOn)}` : "Not registered")}
          {row("Buyer", `${buyer.name} (${buyer.contact})`)}
          {row("Bill amount", inr(bill.amount))}
          {row("Received so far", inr(received(bill)))}
          {row("Unpaid", inr(state.owed))}
          {row("Delivered on", formatDate(bill.delivered))}
          {row("Proof of delivery", bill.proof || "None noted")}
          {row("Terms agreed", `${count(bill.days, "day")}, ${bill.written ? "in writing" : "not in writing"}`)}
          {row("Last day to pay", state.due.on ? `${formatDate(state.due.on)}. ${state.due.why}` : state.due.why)}
          {row("Estimated interest", outside ? `Not shown. ${outside}` : `${inr(added)} up to today`)}
          {!outside && row("Estimate with the unpaid amount", inr(state.owed + added))}
        </dl>
        {!outside && <p className="mt-3 text-sm">This is an estimate, so check it with your CA or lawyer. It uses three times the RBI Bank Rate (now 3 × {legalRate(today) / 3}% = {legalRate(today)}% a year), added monthly, from the day after the last day to pay. Part payments are taken off the bill first.</p>}
        <h2 className="mt-6 text-xl font-semibold">What happened</h2>
        {bill.log.length === 0 ? <p className="mt-2">Nothing noted yet.</p> : <ul className="mt-2 border-t border-line">{newestFirst(bill.log).toReversed().map((e) => <li key={e.id} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 border-b border-line py-1.5"><span className="text-quiet">{formatDate(e.on)}</span><span className="break-words">{describe(e)}</span></li>)}</ul>}
        <h2 className="mt-6 text-xl font-semibold">Keep these with it</h2>
        <ul className="mt-2 list-disc pl-5"><li>The bill and the purchase order</li><li>The signed challan or other proof of delivery</li><li>The WhatsApp messages and emails about payment</li><li>Your Udyam certificate</li></ul>
        {!outside && <p className="mt-4 text-sm">Registered micro and small firms file new claims on the government&apos;s MSME ODR portal, <a className="-my-3 inline-block py-3 font-semibold underline" href="https://odr.msme.gov.in" target="_blank" rel="noreferrer">odr.msme.gov.in</a>.</p>}
      </article>
    </div>
  );
}
