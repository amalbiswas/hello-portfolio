"use client";

import { ArrowLeft, ArrowRight, Check, Plus, QrCode as QrIcon, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { inr } from "@/shared/format";
import { upiLink } from "@/shared/upi";
import { MainAction } from "@/shared/ui/AppShell";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { SERVICE, SLOW, type defaultConfig } from "./config";
import { addTicket, billFor, billNo, canPay, clearTable, count, merge, minutesSince, pick, putTicket, setQty, shareOpen, stateOf, sum, ticketsAt, toCook, totalOf, viewOf, type Bill, type Cafe, type Ticket } from "./logic";
import { BillLines, Lines, LOOKS, Picker, Stepper, useNow, waited } from "./parts";
import { answer, clearOnline } from "./shared";
import { save, store, type Toast } from "./store";

type Props = { cafe: Cafe; config: typeof defaultConfig; showToast: Toast };
const OFFLINE = "No signal. Nothing was changed, so please try again.";

export function Tables({ cafe, open, ...rest }: Props & { open?: number }) {
  const now = useNow();
  const all = Array.from({ length: cafe.tables }, (_, i) => i + 1);
  const waiting = cafe.tickets.filter((t) => t.state === "New").toSorted((a, b) => a.at.localeCompare(b.at));
  const used = all.filter((t) => stateOf(cafe, t) !== "Free").length;
  // A wide screen has room for a table beside the map, so it never starts empty.
  const beside = open ?? waiting[0]?.table ?? all.find((t) => stateOf(cafe, t) !== "Free") ?? 1;
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,28rem)] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_34rem]">
      <div className={`min-w-0 ${open ? "max-lg:hidden" : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl leading-tight lg:text-3xl">Tables</h1>
          <a href="#codes" className="btn btn-outline shrink-0 px-3"><QrIcon aria-hidden className="size-4" />Table codes</a>
        </div>
        <Strip figures={[["In use", `${used} of ${cafe.tables}`], ["New orders", waiting.length], ["Want the bill", all.filter((t) => stateOf(cafe, t) === "Wants the bill").length]]} />
        <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-5 xl:grid-cols-4 xl:gap-x-5">
          {all.map((table) => <li key={table}><TableTile cafe={cafe} table={table} now={now} chosen={table === beside} /></li>)}
        </ul>
        {!open && waiting[0] && <div className="lg:hidden"><MainAction><a href={`#table/${waiting[0].table}`} className="btn btn-primary min-h-12 w-full justify-between text-base"><span>Table {waiting[0].table}, {count(waiting[0].lines)} items, {waited(waiting[0].at, now).toLowerCase()}</span><span className="flex items-center gap-1">Open<ArrowRight aria-hidden className="size-5" /></span></a></MainAction></div>}
      </div>
      <div className={open ? "min-w-0" : "min-w-0 max-lg:hidden"}><TablePanel key={beside} cafe={cafe} table={beside} {...rest} /></div>
    </div>
  );
}

const Strip = ({ figures }: { figures: [string, string | number][] }) => (
  <dl aria-live="polite" className="mt-3 flex divide-x divide-line rounded-(--radius) border border-line bg-[#f6eedf] py-2 text-center">
    {figures.map(([name, value]) => <div key={name} className="flex flex-1 flex-col-reverse px-1"><dt className="text-sm text-quiet">{name}</dt><dd className="text-xl leading-tight font-bold">{value}</dd></div>)}
  </dl>
);

/** A table seen from above, with its chairs: round for four, or square. */
function TableTile({ cafe, table, now, chosen }: { cafe: Cafe; table: number; now: number; chosen: boolean }) {
  const state = stateOf(cafe, table);
  const tickets = ticketsAt(cafe, table);
  const cooking = tickets.find((t) => t.state === "Cooking");
  const fresh = tickets.filter((t) => t.state === "New").flatMap((t) => t.lines);
  const detail = state === "New order" ? inr(sum(fresh)) : state === "Cooking" && cooking ? waited(cooking.at, now) : state === "Free" ? "" : inr(totalOf(billFor(cafe, table, "Cash")));
  const round = table % 3 === 1;
  return (
    <a href={`#table/${table}`} aria-current={chosen ? "true" : undefined} className="group relative mx-auto grid aspect-square w-full max-w-44 place-items-center rounded-2xl lg:aria-current:outline-3 lg:aria-current:outline-offset-4 lg:aria-current:outline-ink">
      {[0, 90, 180, 270].map((turn) => (
        <span key={turn} aria-hidden className="absolute inset-0" style={{ rotate: `${turn + (round ? 45 : 0)}deg` }}><span className={`absolute left-1/2 h-[12%] w-[34%] -translate-x-1/2 rounded-t-lg rounded-b-sm border ${round ? "-top-[1%]" : "top-0"} ${LOOKS[state]}`} /></span>
      ))}
      <span className={`relative grid size-[82%] content-center justify-items-center border-2 p-1 text-center leading-tight group-hover:brightness-95 ${round ? "rounded-full" : "rounded-2xl"} ${LOOKS[state]}`}>
        <strong className="font-bold lg:text-lg">Table {table}</strong><span className="text-sm leading-tight">{state}</span>{detail && <span className="text-sm leading-tight font-bold">{detail}</span>}
      </span>
    </a>
  );
}

function TablePanel({ cafe, table, config, showToast }: Props & { table: number }) {
  const [asking, setAsking] = useState<"order" | "upi" | "pay" | null>(null);
  const [busy, setBusy] = useState(false);
  const now = useNow();
  const tickets = ticketsAt(cafe, table);
  const fresh = tickets.filter((t) => t.state === "New");
  const taken = tickets.filter((t) => t.state !== "New");
  const service = cafe.service.includes(table);
  const lines = merge(taken.flatMap((t) => t.lines));
  const total = totalOf(billFor(cafe, table, "Cash"));
  const online = shareOpen(cafe) ? cafe.share : null;

  async function decide(ticket: Ticket, accept: boolean) {
    const after = (c: Cafe) => putTicket(c, accept ? { ...ticket, state: "Cooking" } : { ...ticket, lines: [] });
    if (ticket.online) {
      if (!online) return showToast("The table codes have closed, so this order can't be answered.");
      setBusy(true);
      try {
        if (!(await answer(online.staff, ticket, accept, after(cafe)))) return showToast("The customer took this order back first.");
      } catch {
        return showToast(OFFLINE);
      } finally {
        setBusy(false);
      }
    }
    store.update(after);
    showToast(accept ? `Table ${table}'s order is in the kitchen` : `Table ${table}'s order was declined`);
  }

  async function pay(paid: Bill["paid"]) {
    const bill = billFor(cafe, table, paid);
    if (online) {
      setBusy(true);
      try {
        const result = await clearOnline(online.staff, table, viewOf(cafe, table, bill));
        if (result === "waiting") { setAsking(null); return showToast("A new order has just come from this table. Answer it first."); }
      } catch {
        return showToast(OFFLINE);
      } finally {
        setBusy(false);
      }
    }
    store.update((c) => clearTable(c, bill));
    setAsking(null);
    window.location.hash = "";
    showToast(`${billNo(bill.no)} paid. Table ${table} is free.`);
  }

  const payable = canPay(cafe, table);
  return (
    <section aria-labelledby="table">
      <a href="#" className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10 lg:hidden"><ArrowLeft aria-hidden className="size-4" />All tables</a>
      <div className="lg:card lg:p-5">
        <div className="flex items-center justify-between gap-3"><h2 id="table" className="title text-2xl">Table {table}</h2><span className={`pill border ${LOOKS[stateOf(cafe, table)]}`}>{stateOf(cafe, table)}</span></div>

        {fresh.map((ticket, i) => (
          <div key={ticket.id} className="mt-4 rounded-(--radius) border-2 border-brand p-4">
            <p className="mb-2 flex justify-between gap-3 font-bold"><span>New order, {inr(sum(ticket.lines))}</span><span className="font-normal text-quiet">{waited(ticket.at, now)}</span></p>
            <Lines lines={ticket.lines} />
            {ticket.note && <p className="mt-1 break-words text-quiet">Note: {ticket.note}</p>}
            {i === 0
              ? <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={busy} onClick={() => decide(ticket, true)}><Check aria-hidden className="size-5" />Accept, send to the kitchen</button></MainAction>
              : <button type="button" className="btn btn-primary mt-3 w-full" disabled={busy} onClick={() => decide(ticket, true)}>Accept this one too</button>}
            <button type="button" className="btn btn-outline mt-2 w-full" disabled={busy} onClick={() => decide(ticket, false)}><X aria-hidden className="size-4" />Decline</button>
          </div>
        ))}

        {taken.map((ticket) => (
          <div key={ticket.id} className="mt-4">
            <h3 className="flex justify-between gap-3 font-bold"><span>{ticket.state}</span><span className="font-normal text-quiet">{waited(ticket.at, now)}</span></h3>
            {ticket.state === "Ready" ? <Lines lines={ticket.lines} /> : (
              <ul className="divide-y divide-line">
                {ticket.lines.map((line) => (
                  <li key={line.id} className="flex items-center justify-between gap-3 py-1.5"><span className="min-w-0 break-words">{line.name}</span>
                    <Stepper name={line.name} qty={line.qty} onChange={(qty) => { const undo = save(setQty(ticket, line, qty), ticket); if (qty < line.qty) showToast(qty ? `One ${line.name} less` : `${line.name} cancelled`, undo); }} />
                  </li>
                ))}
              </ul>
            )}
            {ticket.note && <p className="break-words text-quiet">Note: {ticket.note}</p>}
          </div>
        ))}

        {tickets.length === 0 && <p className="mt-2 text-quiet">This table is free.</p>}
        {fresh.length || payable
          ? <button type="button" className="btn btn-outline mt-4 w-full" onClick={() => setAsking("order")}><Plus aria-hidden className="size-4" />{tickets.length ? "Add items" : "Take an order"}</button>
          : <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setAsking("order")}><Plus aria-hidden className="size-5" />{tickets.length ? "Add items" : "Take an order"}</button></MainAction>}

        {taken.length > 0 && (
          <div className="mt-6 border-t border-line pt-4">
            <h3 className="mb-1 text-lg font-bold">Bill</h3>
            <BillLines lines={lines} gst={cafe.gst} service={service} />
            <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-(--brand-primary)" checked={service} onChange={() => store.update((c) => ({ ...c, service: service ? c.service.filter((t) => t !== table) : [...c.service, table] }))} />The customer agreed to a {SERVICE}% service charge</label>
            {payable ? (
              <>
                <button type="button" className="btn btn-outline mt-2 w-full" onClick={() => setAsking("upi")}><QrIcon aria-hidden className="size-4" />Show UPI code</button>
                <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setAsking("pay")}>Mark {inr(total)} as paid</button></MainAction>
              </>
            ) : <p className="mt-2 text-quiet">The table can pay once the kitchen has finished.</p>}
          </div>
        )}
      </div>

      {asking === "order" && <WaiterOrder cafe={cafe} table={table} close={() => setAsking(null)} showToast={showToast} />}
      {asking === "upi" && (
        <Modal title={`Collect ${inr(total)}`} onClose={() => setAsking(null)}>
          <QrCode text={upiLink(config.upiId, config.companyName, total)} label="UPI QR code" />
          <p className="mt-2 text-center text-sm text-quiet">{config.upiId}. Demo code only. It can&apos;t take a real payment.</p>
          <button type="button" className="btn btn-primary mt-3 w-full" disabled={busy} onClick={() => pay("UPI")}>The payment has arrived</button>
        </Modal>
      )}
      {asking === "pay" && (
        <Modal title={`How was ${inr(total)} paid?`} onClose={() => setAsking(null)}>
          <p className="text-quiet">This app can&apos;t see your bank. Check that the money has arrived. The table is free after this.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">{(["Cash", "UPI"] as const).map((way) => <button key={way} type="button" className="btn btn-primary min-h-12" disabled={busy} onClick={() => pay(way)}>{way}</button>)}</div>
        </Modal>
      )}
    </section>
  );
}

function WaiterOrder({ cafe, table, close, showToast }: { cafe: Cafe; table: number; close: () => void; showToast: Toast }) {
  const [basket, setBasket] = useState<Record<number, number>>({});
  const picked = pick(cafe.menu, basket);
  return (
    <Modal title={`Order for table ${table}`} onClose={close}>
      <Picker menu={cafe.menu} basket={basket} onChange={setBasket} />
      <button type="button" className="btn btn-primary sticky bottom-4 mt-4 min-h-12 w-full text-base" onClick={() => {
        if (!picked.length) return showToast("Add an item first");
        store.update((c) => addTicket(c, table, picked, "", "Cooking"));
        showToast(`Table ${table}'s order is in the kitchen`);
        close();
      }}>{picked.length ? `Send ${count(picked)} to the kitchen, ${inr(sum(picked))}` : "Send to the kitchen"}</button>
    </Modal>
  );
}

export function Kitchen({ cafe, showToast }: { cafe: Cafe; showToast: Toast }) {
  const now = useNow();
  const tickets = toCook(cafe);
  const inState = (state: Ticket["state"]) => cafe.tickets.filter((t) => t.state === state).length;
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">Kitchen board</h1>
      <Strip figures={[["To accept", inState("New")], ["Cooking", tickets.length], ["Ready", inState("Ready")]]} />
      {tickets.length === 0 && <div className="mt-5"><EmptyState text="Orders come here once the staff accept them." /></div>}
      <ol className="mt-5 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {tickets.map((ticket, i) => {
          const slow = minutesSince(ticket.at, now) >= SLOW;
          return (
            <li key={ticket.id} className={`overflow-hidden rounded-(--radius) border-2 bg-surface ${i === 0 ? "border-brand" : "border-accent"}`}>
              <h2 className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xl font-bold text-white ${i === 0 ? "bg-brand" : "bg-accent"}`}>Table {ticket.table}<span className="flex items-center gap-1.5 text-base font-semibold">{slow && <TriangleAlert aria-hidden className="size-5" />}{waited(ticket.at, now)}{slow && ", slow"}</span></h2>
              <div className="p-4">
                <div className="text-xl leading-relaxed"><Lines lines={ticket.lines} /></div>
                {ticket.note && <p className="mt-1 text-lg font-bold break-words text-late">Note: {ticket.note}</p>}
                <button type="button" aria-label={`Table ${ticket.table} is ready`} className={`btn mt-4 min-h-12 w-full text-base text-white hover:brightness-90 ${i === 0 ? "bg-brand" : "bg-accent"}`} onClick={() => showToast(`Table ${ticket.table} is ready to serve`, save({ ...ticket, state: "Ready" }, ticket))}><Check aria-hidden className="size-5" />Mark ready</button>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
