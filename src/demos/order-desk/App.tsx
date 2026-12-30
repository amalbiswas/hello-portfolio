"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { PaperStack } from "@/shared/ui/PaperStack";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, PAPER_STATES, STAGES, startingPapers, type Mode, type OrderDeskConfig } from "./config";
import {
  addDays, buyerView, formatDate, hasLeft, isLate, missingPapers, moveTo, nextId, todayInIndia, type Order,
} from "./logic";
import { loadSamples, save, useHash, useOrders } from "./store";

const MODES: { mode: Mode; label: string }[] = [
  { mode: "manufacturer", label: "Manufacturer" },
  { mode: "wholesaler", label: "Wholesaler" },
];
const FILTERS = ["All", "Late", "Papers missing"] as const;

export default function OrderDesk({ config = defaultConfig }: { config?: OrderDeskConfig }) {
  const orders = useOrders();
  const hash = useHash();
  const [view, id] = hash.slice(1).split("/");
  const [mode, setMode] = useState<Mode>("manufacturer");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);

  if (!orders) return <p className="p-8">Opening your orders…</p>;

  const order = [...orders.manufacturer, ...orders.wholesaler].find((o) => o.id === id);
  const update = (changed: Order) =>
    save({ ...orders, [changed.mode]: orders[changed.mode].map((o) => (o.id === changed.id ? changed : o)) });

  let screen;
  if (view === "buyer") screen = <BuyerPage order={order} />;
  else if (view === "order") screen = order ? <OrderPage key={id} order={order} update={update} /> : <NotFound />;
  else
    screen = (
      <Board
        key={mode}
        mode={mode}
        setMode={setMode}
        orders={orders[mode]}
        add={(added) => save({ ...orders, [mode]: [...orders[mode], added] })}
      />
    );

  return (
    <div style={{ "--brand": config.primaryColor } as CSSProperties} className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-5">
        <p className="text-2xl font-bold text-brand">{config.companyName}</p>
        <p className="text-base text-quiet">Demo only. Please don&apos;t enter real customer details.</p>
      </header>
      <main>{screen}</main>
    </div>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-bold">This order isn&apos;t in the demo</h1>
      <p className="my-4">It may have been cleared when the sample data was loaded again.</p>
      <a href="#" className="btn-main">Back to all orders</a>
    </>
  );
}

function DueDate({ order, today }: { order: Order; today: string }) {
  return isLate(order, today) ? (
    <strong className="text-late">Late, was due {formatDate(order.due)}</strong>
  ) : (
    <span>Due {formatDate(order.due)}</span>
  );
}

function Board({ mode, setMode, orders, add }: {
  mode: Mode;
  setMode: (mode: Mode) => void;
  orders: Order[];
  add: (order: Order) => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [adding, setAdding] = useState(false);
  const today = todayInIndia();
  const late = orders.filter((o) => isLate(o, today));
  const unpapered = orders.filter((o) => o.stage !== "Delivered" && missingPapers(o).length > 0);
  const dueSoon = orders.filter((o) => !hasLeft(o) && o.due >= today && o.due < addDays(today, 7));

  const shown = { All: orders, Late: late, "Papers missing": unpapered }[filter].toSorted(
    (a, b) => Number(hasLeft(a)) - Number(hasLeft(b)) || a.due.localeCompare(b.due),
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    add({
      id: nextId(orders), mode, stage: STAGES[mode][0], papers: startingPapers(mode),
      buyer: text("buyer"), item: text("item"), quantity: text("quantity"), poNumber: text("po"), due: text("due"),
    });
    setAdding(false);
    setFilter("All");
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold tracking-tight">Orders</h1>
        <div role="group" aria-label="Type of business" className="flex rounded-md border border-brand bg-white p-1">
          {MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={mode === option.mode}
              onClick={() => setMode(option.mode)}
              className="min-h-11 rounded px-3 font-semibold text-brand aria-pressed:bg-brand aria-pressed:text-white"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xl">
        {late.length} late, {dueSoon.length} due in the next 7 days, {unpapered.length} with papers missing.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {FILTERS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className="btn-plain aria-pressed:bg-ink aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </div>
        <button type="button" className="btn-main sm:ml-auto" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          {adding ? "Cancel" : "Add order"}
        </button>
      </div>

      {adding && (
        <form onSubmit={submit} className="mt-4 grid gap-4 rounded-md border border-line bg-white p-4 sm:grid-cols-2">
          <TextField name="buyer" label="Buyer (use a made-up name)" autoFocus />
          <TextField name="item" label="Item" />
          <TextField name="quantity" label="Quantity, such as 200 pcs" />
          <label>
            Due date
            <input className="field" type="date" name="due" required defaultValue={addDays(today, 7)} max="2099-12-31" />
          </label>
          <TextField name="po" label="PO number (optional)" required={false} />
          <button className="btn-main self-end">Save order</button>
        </form>
      )}

      <ul className="mt-6 grid gap-3">
        {shown.map((order) => {
          const missing = missingPapers(order);
          const ready = order.papers.filter((p) => p.state === "Ready").length;
          return (
            <li key={order.id}>
              <a
                href={`#order/${order.id}`}
                className={`grid gap-x-6 gap-y-3 rounded-md border-l-8 bg-white p-4 hover:bg-white/60 sm:grid-cols-[1fr_12rem_13rem] sm:items-center ${
                  isLate(order, today) ? "border-late" : hasLeft(order) ? "border-line" : "border-brand"
                }`}
              >
                <span className="min-w-0 break-words">
                  <strong className="block text-xl">{order.item}, {order.quantity}</strong>
                  <span className="text-quiet">{order.buyer}, {order.id}</span>
                </span>
                <span>
                  <strong className="block">{order.stage}</strong>
                  {!hasLeft(order) && <DueDate order={order} today={today} />}
                </span>
                <span className="flex items-center gap-3">
                  <PaperStack ready={ready} missing={missing.length} />
                  {missing.length ? `${missing.length} missing` : "Papers ready"}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && (
        <p className="rounded-md bg-white p-6">
          {filter === "All" ? "No orders yet. Add one, or load the sample data." : "Nothing here. That's good news."}
        </p>
      )}

      <button
        type="button"
        className="btn-plain mt-6"
        onClick={() => {
          if (window.confirm("Load the sample data again? This clears any changes you made in this demo.")) loadSamples();
        }}
      >
        Load sample data
      </button>
    </>
  );
}

function TextField({ name, label, required = true, autoFocus = false }: {
  name: string;
  label: string;
  required?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <label>
      {label}
      {/* The pattern stops a required field being filled with only spaces. */}
      <input
        className="field" name={name} required={required} autoFocus={autoFocus} maxLength={80}
        pattern={required ? ".*\\S.*" : undefined} title={required ? "Please fill this in" : undefined}
      />
    </label>
  );
}

function StageList({ mode, stage }: { mode: Mode; stage: string }) {
  const stages = STAGES[mode];
  const now = stages.indexOf(stage);
  return (
    <ol className="border-l-4 border-line">
      {stages.map((name, i) => (
        <li
          key={name}
          aria-current={i === now ? "step" : undefined}
          className={`-ml-1 border-l-4 py-1.5 pl-4 ${
            i < now ? "border-brand" : i === now ? "border-tag text-2xl font-bold" : "border-line text-quiet"
          }`}
        >
          {name}
          {i < now && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}

function OrderPage({ order, update }: { order: Order; update: (order: Order) => void }) {
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState("");
  const today = todayInIndia();
  const stages = STAGES[order.mode];
  const at = stages.indexOf(order.stage);
  const next = stages[at + 1];
  const missing = missingPapers(order);
  const buyerLink = `${window.location.origin}${window.location.pathname}#buyer/${order.id}`;
  const message =
    `Update on order ${order.id} (${order.item}, ${order.quantity}): ${order.stage}. ` +
    `Due date: ${formatDate(order.due)}. See the status here: ${buyerLink}`;

  function move(stage: string, reason?: string) {
    const moved = moveTo(order, stage, reason);
    setChecking(!moved);
    if (moved) {
      update(moved);
      setNotice(`Moved to ${stage}.`);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(buyerLink);
      setNotice("Buyer link copied.");
    } catch {
      setNotice(`Couldn't copy. The buyer link is ${buyerLink}`);
    }
  }

  return (
    <>
      <a href="#" className="inline-flex min-h-11 items-center underline underline-offset-4">Back to all orders</a>
      <h1 className="mt-2 text-4xl leading-tight font-bold tracking-tight break-words">{order.item}, {order.quantity}</h1>
      <p className="mt-2 text-xl break-words text-quiet">
        {order.buyer}, {order.id}{order.poNumber && `, PO number ${order.poNumber}`}
      </p>
      <p className="mt-1 text-xl"><DueDate order={order} today={today} /></p>
      <p role="status" className="min-h-8 py-1 font-semibold break-words text-brand">{notice}</p>

      <div className="grid gap-4 md:grid-cols-[1fr_1.6fr] md:items-start">
        <section aria-labelledby="progress" className="rounded-md bg-white p-5">
          <h2 id="progress" className="mb-4 text-2xl font-bold">Progress</h2>
          <StageList mode={order.mode} stage={order.stage} />
          <div className="mt-5 grid gap-2">
            {next && <button type="button" className="btn-main" onClick={() => move(next)}>Move to {next}</button>}
            {at > 0 && (
              <button type="button" className="btn-plain" onClick={() => move(stages[at - 1])}>
                Step back to {stages[at - 1]}
              </button>
            )}
          </div>
          {checking && next === "Dispatched" && missing.length > 0 && (
            <DispatchCheck missing={missing} cancel={() => setChecking(false)} send={(reason) => move("Dispatched", reason)} />
          )}
          {order.dispatchReason && (
            <p className="mt-5 rounded-md bg-tag/40 p-3 break-words">
              Sent with papers missing. Reason, not shown to the buyer: {order.dispatchReason}
            </p>
          )}
        </section>

        <section aria-labelledby="papers" className="rounded-md bg-white p-5">
          <h2 id="papers" className="text-2xl font-bold">Papers for this dispatch</h2>
          <p className="text-quiet">
            {missing.length ? `${missing.length} still needed.` : "Nothing missing."} Files aren&apos;t uploaded in this demo.
          </p>
          <ul className="mt-3 divide-y divide-line">
            {order.papers.map((paper) => (
              <li key={paper.name} className="py-3">
                <fieldset className="grid gap-2 lg:grid-cols-[1fr_auto] lg:items-center">
                  <legend className="float-left font-semibold">{paper.name}</legend>
                  <div className="clear-both flex rounded-md border border-line p-1 lg:clear-none">
                    {PAPER_STATES.map((state) => (
                      <label
                        key={state}
                        className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded px-2 text-center text-base whitespace-nowrap has-focus-visible:outline-3 has-focus-visible:outline-ink ${
                          paper.state !== state ? "" : state === "Ready" ? "bg-brand font-semibold text-white"
                            : state === "Needed" ? "bg-late font-semibold text-white" : "bg-line font-semibold"
                        }`}
                      >
                        <input
                          type="radio"
                          className="sr-only"
                          name={paper.name}
                          checked={paper.state === state}
                          onChange={() =>
                            update({ ...order, papers: order.papers.map((p) => (p.name === paper.name ? { ...p, state } : p)) })
                          }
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
      </div>

      <section aria-labelledby="tell" className="mt-4 rounded-md bg-white p-5">
        <h2 id="tell" className="text-2xl font-bold">Tell the buyer</h2>
        <p className="mt-1 max-w-2xl text-quiet">
          WhatsApp opens with the message written. You choose who gets it and press send.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a className="btn-main" href={whatsappLink(message)} target="_blank" rel="noreferrer">Send update on WhatsApp</a>
          <button type="button" className="btn-plain" onClick={copyLink}>Copy buyer link</button>
          <a className="btn-plain" href={`#buyer/${order.id}`}>See what the buyer sees</a>
        </div>
      </section>
    </>
  );
}

function DispatchCheck({ missing, cancel, send }: {
  missing: string[];
  cancel: () => void;
  send: (reason: string) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <form
      className="mt-5 rounded-md border-2 border-late p-4"
      onSubmit={(event) => {
        event.preventDefault();
        send(String(new FormData(event.currentTarget).get("reason")));
      }}
    >
      <h3 ref={heading} tabIndex={-1} className="text-xl font-bold text-late">
        {missing.length === 1 ? "1 paper is missing" : `${missing.length} papers are missing`}
      </h3>
      <ul className="my-2 list-disc pl-5">{missing.map((name) => <li key={name}>{name}</li>)}</ul>
      <TextField name="reason" label="Reason for sending without them" />
      <div className="mt-3 grid gap-2">
        <button type="button" className="btn-main" onClick={cancel}>Hold the dispatch</button>
        <button className="btn-plain">Dispatch anyway</button>
      </div>
    </form>
  );
}

function BuyerPage({ order }: { order?: Order }) {
  if (!order)
    return (
      <>
        <h1 className="text-3xl font-bold">We can&apos;t show this order here</h1>
        <p className="mt-4 max-w-xl">This demo order is only available on the device that created it.</p>
      </>
    );
  const seen = buyerView(order);
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-4xl leading-tight font-bold tracking-tight break-words">{seen.item}, {seen.quantity}</h1>
      <p className="mt-2 text-xl text-quiet">Order {seen.id}, due {formatDate(seen.due)}</p>
      <section aria-label="Progress" className="mt-6 rounded-md bg-white p-5">
        <StageList mode={seen.mode} stage={seen.stage} />
      </section>
      <section aria-labelledby="ready" className="mt-4 rounded-md bg-white p-5">
        <h2 id="ready" className="text-2xl font-bold">Papers ready</h2>
        {seen.readyPapers.length ? (
          <ul className="mt-2 list-disc pl-5">{seen.readyPapers.map((name) => <li key={name}>{name}</li>)}</ul>
        ) : (
          <p className="mt-2">None yet.</p>
        )}
      </section>
      <p className="mt-4 text-base text-quiet">
        Sample order. Changes made in the demo show only on the device where they were made.
      </p>
    </div>
  );
}
