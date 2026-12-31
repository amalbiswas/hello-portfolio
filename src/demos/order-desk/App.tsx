"use client";

import { ArrowLeft, Check, Copy, Eye, MessageCircle, Plus, TriangleAlert } from "lucide-react";
import { Archivo, Big_Shoulders_Stencil } from "next/font/google";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Brand } from "@/shared/brand";
import { useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Kpi, Segmented, useToast } from "@/shared/ui/kit";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, PAPER_STATES, STAGES, startingPapers, type Mode } from "./config";
import {
  addDays, buyerView, formatDate, hasLeft, isLate, missingPapers, moveTo, nextId, todayInIndia, type Order,
} from "./logic";
import { CartonLabel } from "./parts";
import { store } from "./store";
import "./theme.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });
const stencil = Big_Shoulders_Stencil({ subsets: ["latin"], variable: "--font-stencil" });

const MODES: { value: Mode; label: string }[] = [
  { value: "manufacturer", label: "Manufacturer" },
  { value: "wholesaler", label: "Wholesaler" },
];
type Filter = "all" | "late" | "soon" | "papers";

export default function OrderDesk({ config = defaultConfig }: { config?: Brand }) {
  const orders = store.use();
  const hash = useHash();
  const [view, id] = hash.slice(1).split("/");
  const [mode, setMode] = useState<Mode>("manufacturer");
  const [toast, showToast] = useToast();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);

  if (!orders) return <p className="p-8">Opening your orders…</p>;

  const order = [...orders.manufacturer, ...orders.wholesaler].find((o) => o.id === id);
  const update = (changed: Order) =>
    store.set({ ...orders, [changed.mode]: orders[changed.mode].map((o) => (o.id === changed.id ? changed : o)) });

  let screen;
  if (view === "buyer") screen = <BuyerPage order={order} />;
  else if (view === "order")
    screen = order ? <OrderPage key={id} order={order} update={update} showToast={showToast} /> : <NotFound />;
  else
    screen = (
      <Board
        key={mode}
        mode={mode}
        orders={orders[mode]}
        add={(added) => {
          store.set({ ...orders, [mode]: [...orders[mode], added] });
          showToast(`${added.id} added`);
        }}
      />
    );

  return (
    <DemoShell
      brand={config}
      trade="order-desk"
      fonts={`${archivo.variable} ${stencil.variable}`}
      tagline="Orders and dispatch papers"
      onSample={() => {
        store.reset();
        showToast("Sample data loaded");
      }}
      controls={!view && <Segmented label="Type of business" options={MODES} value={mode} onChange={setMode} onDark />}
    >
      {screen}
      {toast}
    </DemoShell>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-extrabold">This order isn&apos;t in the demo</h1>
      <p className="my-4">It may have been cleared when the sample data was loaded again.</p>
      <a href="#" className="btn btn-primary">Back to all orders</a>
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

function Board({ mode, orders, add }: { mode: Mode; orders: Order[]; add: (order: Order) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const today = todayInIndia();
  const lists: Record<Filter, Order[]> = {
    all: orders,
    late: orders.filter((o) => isLate(o, today)),
    soon: orders.filter((o) => !hasLeft(o) && o.due >= today && o.due < addDays(today, 7)),
    papers: orders.filter((o) => o.stage !== "Delivered" && missingPapers(o).length > 0),
  };
  const shown = lists[filter].toSorted(
    (a, b) => Number(hasLeft(a)) - Number(hasLeft(b)) || a.due.localeCompare(b.due),
  );
  const kpis: { key: Filter; label: string; tone: string }[] = [
    { key: "all", label: "All orders", tone: "text-ink" },
    { key: "late", label: "Late", tone: "text-late" },
    { key: "soon", label: "Due in 7 days", tone: "text-brand" },
    { key: "papers", label: "Papers missing", tone: "text-amber-700" },
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    add({
      id: nextId(orders), mode, stage: STAGES[mode][0], papers: startingPapers(mode),
      buyer: text("buyer"), item: text("item"), quantity: text("quantity"), poNumber: text("po"), due: text("due"),
    });
    setAdding(false);
    setFilter("all");
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-4xl leading-none">Orders</h1>
        <button type="button" className={`btn ${adding ? "btn-outline" : "btn-primary"}`} aria-expanded={adding} onClick={() => setAdding(!adding)}>
          {adding ? "Cancel" : <><Plus aria-hidden className="size-4" />Add order</>}
        </button>
      </div>

      {adding && (
        <form onSubmit={submit} className="card mt-4 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <TextField name="buyer" label="Buyer (use a made-up name)" autoFocus />
          <TextField name="item" label="Item" />
          <TextField name="quantity" label="Quantity, such as 200 pcs" />
          <label className="label">
            Due date
            <input className="field" type="date" name="due" required defaultValue={addDays(today, 7)} max="2099-12-31" />
          </label>
          <TextField name="po" label="PO number (optional)" required={false} />
          <button className="btn btn-primary self-end">Save order</button>
        </form>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map(({ key, label, tone }) => (
          <Kpi key={key} label={label} tone={tone} value={lists[key].length} active={filter === key} onClick={() => setFilter(key)} />
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            text={orders.length ? "No orders match this filter." : "No orders yet."}
            action={orders.length ? "Show all orders" : "Load Sample Data"}
            onAction={() => (orders.length ? setFilter("all") : store.reset())}
          />
        </div>
      ) : (
        <div className="-mx-4 mt-6 px-4 max-lg:grid max-lg:gap-8 md:max-lg:grid-cols-2 md:max-lg:gap-x-0 lg:-mx-8 lg:grid lg:auto-cols-fr lg:grid-flow-col lg:px-8">
          {STAGES[mode].map((stage) => {
            const here = shown.filter((o) => o.stage === stage);
            return (
              <section key={stage} aria-labelledby={stage} className={`flex min-w-0 flex-col ${here.length ? "" : "max-lg:hidden"}`}>
                <h2 id={stage} className="flex items-baseline justify-between gap-2 display px-2 text-2xl leading-none">{stage}<span>{here.length}</span></h2>
                <ul className="mt-3 grid flex-1 content-end gap-x-3 gap-y-1 px-2 max-lg:grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] lg:min-h-72">
                  {here.map((order) => {
                    const missing = missingPapers(order).length;
                    return (
                      <li key={order.id}>
                        <a href={`#order/${order.id}`} className="carton block p-2.5">
                          <CartonLabel
                            item={`${order.item}, ${order.quantity}`} detail={`${order.id} for ${order.buyer}`}
                            ready={order.papers.filter((p) => p.state === "Ready").length} missing={missing}
                          >
                            <span className="mt-1 block text-sm">
                              {hasLeft(order) ? <span className="text-quiet">Was due {formatDate(order.due)}</span> : <DueDate order={order} today={today} />}
                            </span>
                          </CartonLabel>
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <div aria-hidden className="belt" />
              </section>
            );
          })}
        </div>
      )}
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
    <label className="label">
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
    <ol>
      {stages.map((name, i) => (
        <li key={name} aria-current={i === now ? "step" : undefined} className="relative flex items-center gap-3 pb-4 last:pb-0">
          {i < stages.length - 1 && <span aria-hidden className={`absolute top-7 left-[13px] h-full w-0.5 ${i < now ? "bg-brand" : "bg-line"}`} />}
          <span
            aria-hidden
            className={`relative grid size-7 shrink-0 place-items-center rounded-full border-2 ${
              i < now ? "border-brand bg-brand text-white" : i === now ? "border-brand bg-surface" : "border-edge bg-surface"
            }`}
          >
            {i < now ? <Check className="size-4" /> : i === now && <span className="size-2.5 rounded-full bg-brand" />}
          </span>
          <span className={i === now ? "font-bold" : i > now ? "text-quiet" : ""}>
            {name}{i < now && <span className="sr-only"> (done)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function OrderPage({ order, update, showToast }: {
  order: Order;
  update: (order: Order) => void;
  showToast: (text: string) => void;
}) {
  const [checking, setChecking] = useState(false);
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
      showToast(`Moved to ${stage}.`);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(buyerLink);
      showToast("Buyer link copied.");
    } catch {
      showToast(`Couldn't copy. The buyer link is ${buyerLink}`);
    }
  }

  return (
    <>
      <a href="#" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand hover:underline"><ArrowLeft aria-hidden className="size-4" />Back to all orders</a>
      <h1 className="mt-2 text-4xl leading-none break-words">{order.item}, {order.quantity}</h1>
      <p className="mt-1 break-words text-quiet">
        {order.buyer}, {order.id}{order.poNumber && `, PO number ${order.poNumber}`}
      </p>
      <p className="mt-1 mb-5"><DueDate order={order} today={today} /></p>

      <div className="grid gap-4 md:grid-cols-[1fr_1.6fr] md:items-start 2xl:grid-cols-[1fr_1.7fr_1fr]">
        <section aria-labelledby="progress" className="card p-5">
          <h2 id="progress" className="mb-4 text-lg font-bold">Progress</h2>
          <StageList mode={order.mode} stage={order.stage} />
          <div className="mt-5 grid gap-2">
            {next && <button type="button" className="btn btn-primary" onClick={() => move(next)}>Move to {next}</button>}
            {at > 0 && (
              <button type="button" className="btn btn-outline" onClick={() => move(stages[at - 1])}>
                Step back to {stages[at - 1]}
              </button>
            )}
          </div>
          {checking && next === "Dispatched" && missing.length > 0 && (
            <DispatchCheck missing={missing} cancel={() => setChecking(false)} send={(reason) => move("Dispatched", reason)} />
          )}
          {order.dispatchReason && (
            <p className="mt-5 rounded-(--control-radius) border border-amber-300 bg-amber-50 p-3 text-sm break-words text-amber-900">
              Sent with papers missing. Reason, not shown to the buyer: {order.dispatchReason}
            </p>
          )}
        </section>

        <section aria-labelledby="papers" className="card p-5">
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

      <section aria-labelledby="tell" className="card p-5 md:col-span-2 2xl:col-span-1">
        <h2 id="tell" className="text-lg font-bold">Tell the buyer</h2>
        <p className="mt-1 max-w-2xl text-quiet">
          WhatsApp opens with the message written. You choose who gets it and press send.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a className="btn btn-whatsapp" href={whatsappLink(message)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden className="size-4" />Send update on WhatsApp</a>
          <button type="button" className="btn btn-outline" onClick={copyLink}><Copy aria-hidden className="size-4" />Copy buyer link</button>
          <a className="btn btn-outline" href={`#buyer/${order.id}`}><Eye aria-hidden className="size-4" />See what the buyer sees</a>
        </div>
      </section>
      </div>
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
      className="mt-5 rounded-(--radius) border border-rose-300 bg-rose-50 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        send(String(new FormData(event.currentTarget).get("reason")));
      }}
    >
      <h3 ref={heading} tabIndex={-1} className="flex items-center gap-2 font-bold text-late">
        <TriangleAlert aria-hidden className="size-5" />
        {missing.length === 1 ? "1 paper is missing" : `${missing.length} papers are missing`}
      </h3>
      <ul className="my-2 list-disc pl-5">{missing.map((name) => <li key={name}>{name}</li>)}</ul>
      <TextField name="reason" label="Reason for sending without them" />
      <div className="mt-3 grid gap-2">
        <button type="button" className="btn btn-primary" onClick={cancel}>Hold the dispatch</button>
        <button className="btn btn-outline">Dispatch anyway</button>
      </div>
    </form>
  );
}

function BuyerPage({ order }: { order?: Order }) {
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
      <h1 className="text-4xl leading-none break-words">{seen.item}, {seen.quantity}</h1>
      <p className="mt-1 text-quiet">Order {seen.id}, due {formatDate(seen.due)}</p>
      <section aria-label="Progress" className="mt-6 card p-5">
        <StageList mode={seen.mode} stage={seen.stage} />
      </section>
      <section aria-labelledby="ready" className="mt-4 card p-5">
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
