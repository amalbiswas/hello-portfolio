"use client";

import { ArrowLeft, Copy, FileCheck, MessageCircle, Minus, Square, SquareCheckBig, TriangleAlert, Truck } from "lucide-react";
import { MainAction } from "@/shared/ui/AppShell";
import { whatsappLink } from "@/shared/whatsapp";
import { STAGES } from "./config";
import { buyerView, formatDate, hasLeft, isLate, missingPapers, moveTo, todayInIndia, withPaper, type Order } from "./logic";
import { MoveOn, StageList, type Save } from "./parts";

export function OrderPage({ order, save, showToast }: { order: Order; save: Save; showToast: (text: string) => void }) {
  const stages = STAGES[order.mode];
  const at = stages.indexOf(order.stage);
  const missing = missingPapers(order);
  const late = isLate(order, todayInIndia());
  const buyerLink = `${window.location.origin}${window.location.pathname}#buyer/${order.id}`;
  const message =
    `Update on order ${order.id} (${order.item}, ${order.quantity}): ${order.stage}. ` +
    `Due date: ${formatDate(order.due)}. See the status here: ${buyerLink}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(buyerLink);
      showToast("Buyer link copied.");
    } catch {
      showToast(`Couldn't copy. The buyer link is ${buyerLink}`);
    }
  }

  function stepBack() {
    const moved = moveTo(order, stages[at - 1]);
    if (moved) save(moved, `Back to ${moved.stage}`);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <a href="#" className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />All orders</a>
      <h1 className="text-2xl leading-tight break-words lg:text-3xl">{order.id} for {order.buyer}</h1>
      <p className="mt-1 break-words text-quiet">{order.quantity} {order.item}{order.poNumber && `. PO number ${order.poNumber}`}. <span className={late ? "font-bold text-late" : ""}>{late ? "Late, was due" : hasLeft(order) ? "Was due" : "Due"} {formatDate(order.due)}</span></p>
      <p className="mt-3 font-semibold">Stage {at + 1} of {stages.length}: {order.stage}</p>
      <div aria-hidden className="mt-1.5 flex gap-1">{stages.map((name, i) => <span key={name} className={`h-2 flex-1 rounded-xs ${i <= at ? "bg-brand" : "bg-line"}`} />)}</div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="papers">
          <h2 id="papers" className="text-lg font-bold">Papers for this dispatch</h2>
          <p className="text-sm text-quiet">Files aren&apos;t uploaded in this demo.</p>
          <ul className="mt-3 grid gap-3">
            {order.papers.map(({ name, state }) => {
              const next = name === missing[0];
              const set = (to: typeof state) => save(withPaper(order, name, to), `${name}: ${to.toLowerCase()}`);
              const Icon = state === "Ready" ? SquareCheckBig : state === "Not required" ? Minus : next ? TriangleAlert : Square;
              return (
                <li key={name} className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-(--radius) border p-3 ${next ? "border-brand bg-[#3b3212]" : "border-line bg-surface"}`}>
                  <Icon aria-hidden className={`size-6 shrink-0 ${state === "Ready" ? "text-good" : next ? "text-brand" : "text-quiet"}`} />
                  <p className="min-w-32 flex-1 leading-tight"><strong className={`block font-bold ${state === "Ready" ? "text-good" : next ? "text-brand" : "text-quiet"}`}>{state === "Ready" ? "Checked" : state === "Needed" ? "Pending" : "Not needed"}</strong>{name}</p>
                  <span className="flex gap-1.5">
                    {state === "Needed" && <button type="button" aria-label={`${name} isn't needed`} className="btn px-2.5 text-quiet hover:bg-ink/10" onClick={() => set("Not required")}>Not needed</button>}
                    {state === "Needed" ? <button type="button" aria-label={`${name} is ready`} className="btn btn-outline bg-transparent px-3" onClick={() => set("Ready")}>Mark ready</button>
                      : <button type="button" aria-label={`${name} is needed`} className="btn px-2.5 text-quiet hover:bg-ink/10" onClick={() => set("Needed")}>{state === "Ready" ? "Uncheck" : "Add it"}</button>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="grid gap-4">
          {!hasLeft(order) && missing.length > 0 && <p className="flex items-center gap-2.5 rounded-(--radius) bg-brand p-3.5 font-bold text-on-brand"><TriangleAlert aria-hidden className="size-6 shrink-0" />This order shouldn&apos;t leave until {missing.length === 1 ? `the ${missing[0].toLowerCase()} is ready` : `${missing.length} papers are ready`}</p>}
          {at < stages.length - 1 && <MainAction><MoveOn order={order} save={save} /></MainAction>}
          {order.dispatchReason && <p className="rounded-(--radius) border border-brand p-3 text-sm break-words">Sent with papers missing. Reason, not shown to the buyer: {order.dispatchReason}</p>}
          <section aria-labelledby="tell" className="card p-4">
            <h2 id="tell" className="text-lg font-bold">Tell the buyer</h2>
            <p className="mt-1 text-quiet">WhatsApp opens with the message written. You choose who gets it and press send.</p>
            <div className="mt-4 grid gap-2">
              <a className="btn btn-whatsapp" href={whatsappLink(message)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden className="size-4" />Send update on WhatsApp</a>
              <button type="button" className="btn btn-outline" onClick={copyLink}><Copy aria-hidden className="size-4" />Copy buyer link</button>
            </div>
          </section>
          {at > 0 && <button type="button" className="btn text-quiet hover:bg-ink/10" onClick={stepBack}>Step back to {stages[at - 1]}</button>}
        </div>
      </div>
    </div>
  );
}

export function BuyerPage({ order }: { order?: Order }) {
  if (!order)
    return (
      <>
        <h1 className="text-2xl font-extrabold">We can&apos;t show this order here</h1>
        <p className="mt-4 max-w-xl">This demo order is only available on the device that created it.</p>
      </>
    );
  const seen = buyerView(order);
  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-quiet">Order {seen.id}</p>
      <h1 className="flex items-center gap-3 text-4xl leading-tight text-brand lg:text-5xl"><Truck aria-hidden className="size-10 shrink-0 lg:size-14" />{seen.stage === "Dispatched" ? "On its way" : seen.stage}</h1>
      <p className="mt-1 text-lg font-semibold">{hasLeft(order) ? "Was due" : "Due"} {formatDate(seen.due)}</p>
      <p className="break-words text-quiet">{seen.quantity} {seen.item}</p>
      <div className="mt-5 grid items-start gap-6 border-t border-line pt-5 md:grid-cols-2">
        <section aria-label="Progress"><StageList mode={seen.mode} stage={seen.stage} /></section>
        <section aria-labelledby="ready">
          <h2 id="ready" className="font-bold">Papers ready for you</h2>
          {seen.readyPapers.length ? <ul className="mt-2 grid gap-2">{seen.readyPapers.map((name) => <li key={name} className="card flex min-h-12 items-center gap-2.5 px-3.5"><FileCheck aria-hidden className="size-5 text-good" />{name}</li>)}</ul> : <p className="mt-2 text-quiet">None yet.</p>}
          <p className="mt-4 text-sm text-quiet">Sample order. Changes made in the demo show only on the device where they were made.</p>
        </section>
      </div>
    </div>
  );
}
