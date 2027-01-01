"use client";

import { ChevronRight, TriangleAlert } from "lucide-react";
import type { FormEvent } from "react";
import { EmptyState } from "@/shared/ui/kit";
import { STAGES, startingPapers, type Mode } from "./config";
import { addDays, formatDate, hasLeft, isLate, lanes, missingPapers, nextId, todayInIndia, withPaper, type Order } from "./logic";
import { PaperTick, TextField, type Save } from "./parts";

const byDue = (a: Order, b: Order) => a.due.localeCompare(b.due);

/** The line from order to delivery. Each stage is a panel, and the one held up by papers is lit. */
export function OrderList({ mode, orders }: { mode: Mode; orders: Order[] }) {
  const today = todayInIndia();
  const all = lanes(orders, mode);
  const held = all.reduce((sum, lane) => sum + (lane.held ? lane.orders.length : 0), 0);
  const late = orders.filter((o) => isLate(o, today)).length;
  if (!orders.length) return <><h1 className="mb-4 text-2xl">No orders yet</h1><EmptyState text="Orders show here by stage, from confirmed to delivered." action="Add order" onAction={() => { window.location.hash = "new"; }} /></>;
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">{held ? `${held} packed ${held === 1 ? "order is" : "orders are"} held up by papers` : "No packed order is held up"}</h1>
      <p className="mt-0.5 text-quiet">{late ? `${late} ${late === 1 ? "order is" : "orders are"} past the due date.` : "Nothing is late."}</p>
      <ol className="mt-4 grid items-start gap-3 md:grid-cols-2 lg:gap-5 xl:grid-cols-3 2xl:grid-cols-4">
        {all.map((lane, i) => {
          const lit = lane.held && lane.orders.length > 0;
          return (
            <li key={lane.name} className={`overflow-hidden rounded-(--radius) border ${lit ? "border-brand bg-[#3b3212]" : "border-line bg-surface"}`}>
              <h2 className={`flex items-center justify-between gap-3 px-3.5 py-2.5 font-bold ${lit ? "bg-[#574813]" : "bg-[#383838]"}`}>
                <span>{i + 1}. {lane.name}</span>
                <span className="flex items-center gap-1.5">{lit && <TriangleAlert aria-hidden className="size-5 text-brand" />}{lane.orders.length}<span className="sr-only"> orders</span></span>
              </h2>
              {lane.orders.length > 0 && (
                <ul className={`divide-y border-t ${lit ? "divide-brand/40 border-brand" : "divide-line border-line"}`}>
                  {lane.orders.map((o) => (
                    <li key={o.id}>
                      <a href={`#order/${o.id}`} className="flex items-start gap-2 p-3.5 hover:bg-white/5">
                        <span className="min-w-0 flex-1">
                          <strong className="block text-lg leading-tight font-bold break-words">{o.buyer}</strong>
                          <span className="mt-0.5 block break-words text-quiet">{o.quantity} {o.item}</span>
                          <span className="mt-2 flex flex-wrap gap-1.5"><Chip order={o} today={today} /><span className="chip text-quiet">{o.id}</span></span>
                        </span>
                        <ChevronRight aria-hidden className="mt-1 size-5 shrink-0 text-quiet" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Chip({ order, today }: { order: Order; today: string }) {
  const missing = missingPapers(order);
  return (
    <>
      {order.stage === "Packed" && missing.length > 0 && <span className="chip whitespace-normal text-late">Missing {missing.join(", ").toLowerCase()}</span>}
      {order.stage === "Packed" && !missing.length && <span className="chip text-good">All papers ready</span>}
      <span className={`chip ${isLate(order, today) ? "text-late" : hasLeft(order) ? "text-quiet" : "text-ink"}`}>{isLate(order, today) ? `Late, was due ${formatDate(order.due)}` : `${hasLeft(order) ? "Was due" : "Due"} ${formatDate(order.due)}`}</span>
    </>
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
          <section key={name} aria-label={name} className="card overflow-hidden">
            <h2 className="bg-[#383838] px-3.5 py-2.5 font-bold">{name}</h2>
            <ul className="divide-y divide-line px-3.5">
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
