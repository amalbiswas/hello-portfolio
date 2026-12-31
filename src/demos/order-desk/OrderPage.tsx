"use client";

import { ArrowLeft, Copy, MessageCircle } from "lucide-react";
import { MainAction } from "@/shared/ui/AppShell";
import { whatsappLink } from "@/shared/whatsapp";
import { PAPER_STATES, SHORT, STAGES } from "./config";
import { buyerView, formatDate, missingPapers, moveTo, todayInIndia, withPaper, type Order } from "./logic";
import { DueDate, MoveOn, StageLine, StageList, type Save } from "./parts";

export function OrderPage({ order, save, showToast }: { order: Order; save: Save; showToast: (text: string) => void }) {
  const stages = STAGES[order.mode];
  const at = stages.indexOf(order.stage);
  const missing = missingPapers(order);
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
      <a href="#" className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-4 hover:underline"><ArrowLeft aria-hidden className="size-4" />All orders</a>
      <h1 className="text-2xl leading-tight break-words lg:text-3xl">{order.item}, {order.quantity}</h1>
      <p className="mt-1 break-words text-quiet">
        {order.buyer}, {order.id}{order.poNumber && `, PO number ${order.poNumber}`}
      </p>
      <p className="mt-1"><DueDate order={order} today={todayInIndia()} /></p>
      <StageLine label="Progress" steps={stages.map((name, i) => ({ name, label: SHORT[name] ?? name, mark: i < at ? "done" : "", on: i === at }))} />

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section aria-labelledby="papers" className="card p-4">
          <h2 id="papers" className="text-lg font-bold">Papers for this dispatch</h2>
          <p className="text-quiet">
            {missing.length ? `${missing.length} still needed.` : "Nothing missing."} Files aren&apos;t uploaded in this demo.
          </p>
          <ul className="mt-3 divide-y divide-line">
            {order.papers.map((paper) => (
              <li key={paper.name} className="py-3">
                <fieldset className="grid gap-2 lg:grid-cols-[1fr_auto] lg:items-center">
                  <legend className="float-left font-semibold">{paper.name}</legend>
                  <div className="clear-both flex rounded-(--control-radius) bg-ink/5 p-1 lg:clear-none">
                    {PAPER_STATES.map((state) => (
                      <label
                        key={state}
                        className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-center text-sm whitespace-nowrap has-focus-visible:outline-2 has-focus-visible:outline-brand ${
                          paper.state !== state ? "text-quiet" : state === "Ready" ? "bg-emerald-700 font-semibold text-white"
                            : state === "Needed" ? "bg-late font-semibold text-white" : "bg-surface font-semibold shadow-sm"
                        }`}
                      >
                        <input
                          type="radio"
                          className="sr-only"
                          name={paper.name}
                          checked={paper.state === state}
                          onChange={() => save(withPaper(order, paper.name, state), `${paper.name}: ${state.toLowerCase()}`)}
                        />
                        {state}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-4">
          {at < stages.length - 1 && <MainAction><MoveOn order={order} save={save} /></MainAction>}
          {order.dispatchReason && (
            <p className="rounded-(--control-radius) border border-amber-300 bg-amber-50 p-3 text-sm break-words text-amber-900">
              Sent with papers missing. Reason, not shown to the buyer: {order.dispatchReason}
            </p>
          )}
          <section aria-labelledby="tell" className="card p-4">
            <h2 id="tell" className="text-lg font-bold">Tell the buyer</h2>
            <p className="mt-1 max-w-2xl text-quiet">
              WhatsApp opens with the message written. You choose who gets it and press send.
            </p>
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
    <div className="mx-auto max-w-lg">
      <h1 className="text-3xl leading-tight break-words">{seen.item}, {seen.quantity}</h1>
      <p className="mt-1 text-quiet">Order {seen.id}, due {formatDate(seen.due)}</p>
      <section aria-label="Progress" className="mt-6 card p-4">
        <StageList mode={seen.mode} stage={seen.stage} />
      </section>
      <section aria-labelledby="ready" className="mt-4 card p-4">
        <h2 id="ready" className="text-lg font-bold">Papers ready</h2>
        {seen.readyPapers.length ? (
          <ul className="mt-2 list-disc pl-5">{seen.readyPapers.map((name) => <li key={name}>{name}</li>)}</ul>
        ) : (
          <p className="mt-2">None yet.</p>
        )}
      </section>
      <p className="mt-4 text-sm text-quiet">
        Sample order. Changes made in the demo show only on the device where they were made.
      </p>
    </div>
  );
}
