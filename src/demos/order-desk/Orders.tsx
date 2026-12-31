"use client";

import { ChevronRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState } from "@/shared/ui/kit";
import { SHORT, STAGES, startingPapers, type Mode } from "./config";
import { addDays, formatDate, hasLeft, isLate, missingPapers, nextId, todayInIndia, withPaper, type Order } from "./logic";
import { DueDate, MoveOn, PaperTick, StageLine, TextField, type Save } from "./parts";

const byDue = (a: Order, b: Order) => a.due.localeCompare(b.due);
const papersReady = (order: Order) => (missingPapers(order).length ? `Needs ${missingPapers(order).join(", ")}` : "All papers ready");

/** A phone gets one line of stages and a list. A laptop has room for the whole board. */
export function OrderList({ mode, orders, save }: { mode: Mode; orders: Order[]; save: Save }) {
  const [stage, setStage] = useState("");
  const today = todayInIndia();
  const inHand = orders.filter((o) => !hasLeft(o)).sort(byDue);
  const sent = orders.filter(hasLeft).sort(byDue);
  const blocked = inHand.filter((o) => missingPapers(o).length).length;
  const late = inHand.filter((o) => isLate(o, today)).length;
  const shown = (list: Order[]) => list.filter((o) => !stage || o.stage === stage);
  const [first, ...rest] = shown(inHand);

  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">
        {blocked ? `${blocked} ${blocked === 1 ? "order" : "orders"} can't leave yet` : inHand.length ? "Every order can leave" : "No orders to send"}
      </h1>
      <p className="mt-0.5 text-quiet">{blocked ? "Papers are missing. " : ""}{late ? `${late} ${late === 1 ? "order is" : "orders are"} late.` : "Nothing is late."}</p>

      {orders.length === 0 ? <div className="mt-4"><EmptyState text="No orders yet." action="Add order" onAction={() => { window.location.hash = "new"; }} /></div> : (
        <>
          <div className="lg:hidden">
            <StageLine
              label="Show one stage"
              steps={STAGES[mode].map((name) => ({ name, label: SHORT[name] ?? name, mark: orders.filter((o) => o.stage === name).length, on: stage === name }))}
              onPick={(name) => setStage(stage === name ? "" : name)}
            />
            {stage && (
              <p className="mt-1 flex items-center justify-between gap-3">
                <strong className="font-bold">{stage}</strong>
                <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setStage("")}>Show all orders</button>
              </p>
            )}
            {stage && !first && !shown(sent).length && <p className="mt-2 text-quiet">No orders at this stage.</p>}
            {first && (
              <section aria-label="Next order" className="card mt-3">
                <OrderLink order={first} today={today} />
                <div className="border-t border-line px-3 pt-2 pb-3">
                  {missingPapers(first).length > 0 && <h2 className="font-bold">Needed before it leaves</h2>}
                  <ul>
                    {missingPapers(first).map((name) => (
                      <li key={name}><PaperTick label={name} tick={() => save(withPaper(first, name, "Ready"), `${name} is ready`)} /></li>
                    ))}
                  </ul>
                  {!missingPapers(first).length && <p className="font-semibold text-emerald-800">All papers ready</p>}
                  <div className="mt-2"><MoveOn order={first} save={save} /></div>
                </div>
              </section>
            )}
            {rest.length > 0 && <ul className="mt-3 grid gap-2">{rest.map((o) => <li key={o.id} className="card"><OrderLink order={o} today={today} papers /></li>)}</ul>}
            {shown(sent).length > 0 && (
              <section className="mt-5">
                <h2 className="font-bold">Already sent</h2>
                <ul className="mt-2 grid gap-2">{shown(sent).map((o) => <li key={o.id} className="card"><OrderLink order={o} today={today} papers={missingPapers(o).length > 0} /></li>)}</ul>
              </section>
            )}
          </div>

          <div className="mt-6 grid auto-cols-fr grid-flow-col gap-3 max-lg:hidden">
            {STAGES[mode].map((name) => {
              const here = [...inHand, ...sent].filter((o) => o.stage === name);
              return (
                <section key={name} aria-labelledby={name} className="min-w-0 rounded-(--radius) bg-ink/6 p-2">
                  <h2 id={name} className="flex items-baseline justify-between gap-2 px-1.5 pt-1 font-bold">{name}<span className="text-quiet">{here.length}</span></h2>
                  <ul className="mt-2 grid min-h-72 content-start gap-2">
                    {here.map((order) => (
                      <li key={order.id}>
                        <a href={`#order/${order.id}`} className="card block p-3 leading-tight hover:border-ink">
                          <strong className="block font-bold break-words">{order.item}, {order.quantity}</strong>
                          <span className="mt-1 block text-sm break-words text-quiet">{order.id} for {order.buyer}</span>
                          <span className="mt-1 block text-sm"><DueDate order={order} today={today} /></span>
                          <span className={`mt-2.5 block border-t border-line pt-2.5 text-sm font-semibold ${missingPapers(order).length ? "" : "text-emerald-800"}`}>{papersReady(order)}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

function OrderLink({ order, today, papers = false }: { order: Order; today: string; papers?: boolean }) {
  return (
    <a href={`#order/${order.id}`} className="flex items-center gap-2 rounded-(--radius) p-3 leading-tight hover:bg-canvas">
      <span className="min-w-0 flex-1">
        <strong className="block text-lg leading-tight font-bold break-words">{order.item}, {order.quantity}</strong>
        <span className="mt-1 block text-sm break-words text-quiet">{order.id} for {order.buyer}</span>
        <span className="mt-1 block text-sm"><strong className="font-bold">{order.stage}</strong>. <DueDate order={order} today={today} /></span>
        {papers && <span className="mt-1 block text-sm">{papersReady(order)}</span>}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-quiet" />
    </a>
  );
}

/** The same missing papers, grouped by paper, for whoever prepares them. */
export function Papers({ orders, save }: { orders: Order[]; save: Save }) {
  const waiting = orders.filter((o) => o.stage !== "Delivered" && missingPapers(o).length).sort((a, b) => Number(hasLeft(a)) - Number(hasLeft(b)) || byDue(a, b));
  const names = [...new Set(waiting.flatMap(missingPapers))];
  const total = waiting.reduce((sum, o) => sum + missingPapers(o).length, 0);
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">{total ? `${total} ${total === 1 ? "paper" : "papers"} to prepare` : "Every paper is ready"}</h1>
      <p className="mt-0.5 text-quiet">{total ? "Tick a paper when it's ready. " : ""}Files aren&apos;t uploaded in this demo.</p>
      <div className="mt-4 grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
        {names.map((name) => (
          <section key={name} aria-label={name} className="card p-3">
            <h2 className="font-bold">{name}</h2>
            <ul className="mt-1 divide-y divide-line">
              {waiting.filter((o) => missingPapers(o).includes(name)).map((o) => (
                <li key={o.id}>
                  <PaperTick
                    label={`${o.item}, ${o.quantity}`} detail={`${o.id}, ${hasLeft(o) ? "already sent" : `due ${formatDate(o.due)}`}`}
                    tick={() => save(withPaper(o, name, "Ready"), `${name} is ready for ${o.id}`)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

export function NewOrder({ mode, orders, add }: { mode: Mode; orders: Order[]; add: (order: Order) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    add({
      id: nextId(orders), mode, stage: STAGES[mode][0], papers: startingPapers(mode),
      buyer: text("buyer"), item: text("item"), quantity: text("quantity"), poNumber: text("po"), due: text("due"),
    });
  }
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-xl gap-4">
      <h1 className="text-2xl leading-tight lg:text-3xl">Add order</h1>
      <TextField name="buyer" label="Buyer (use a made-up name)" />
      <TextField name="item" label="Item" />
      <TextField name="quantity" label="Quantity, such as 200 pcs" />
      <label className="label">
        Due date
        <input className="field" type="date" name="due" required defaultValue={addDays(todayInIndia(), 7)} max="2099-12-31" />
      </label>
      <TextField name="po" label="PO number (optional)" required={false} />
      <button className="btn btn-primary min-h-12">Save order</button>
    </form>
  );
}
