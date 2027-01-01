"use client";

import { Check, ChefHat, Hourglass, ReceiptIndianRupee } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { inr } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { MAX_NOTE } from "./config";
import { addTicket, count, merge, pick, putTicket, sum, ticketsAt, viewOf, type Cafe, type Item, type Ticket, type View } from "./logic";
import { BillLines, Lines, Notice, PaidBill, Picker } from "./parts";
import { askForBill, cancelOrder, isToken, readVisit, sendOrder, sit, type Visit } from "./shared";
import { store, type Toast } from "./store";

type Shown = Pick<Ticket, "id" | "lines" | "note"> & { state: Ticket["state"] | "Declined" };

const SAYS = {
  New: { text: "Waiting for the cafe to accept", Icon: Hourglass },
  Cooking: { text: "The kitchen is making this", Icon: ChefHat },
  Ready: { text: "Ready", Icon: Check },
  Declined: { text: "The cafe couldn't take this order. Please ask the staff.", Icon: Hourglass },
};

/** A customer's menu, order and bill. `send` and `cancel` return false when it didn't work. */
function Table({ name, table, menu, orders, view, asked, send, cancel, ask }: {
  name: string; table: number; menu: Item[]; orders: Shown[]; view: View | null; asked: boolean;
  send: (basket: Record<number, number>, note: string) => Promise<boolean>; cancel: (id: string) => Promise<boolean>; ask: () => Promise<void>;
}) {
  const [basket, setBasket] = useState<Record<number, number>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const picked = pick(menu, basket);
  const served = orders.filter((o) => o.state === "Cooking" || o.state === "Ready");
  const run = async (work: () => Promise<unknown>) => { setBusy(true); try { await work(); } finally { setBusy(false); } };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="-mx-4 -mt-4 border-b border-line bg-[#f6eedf] px-4 py-5 text-center lg:mx-0 lg:mt-0 lg:rounded-(--radius) lg:border"><h1 className="text-3xl">{name}</h1><p className="text-lg text-quiet">Table {table}</p></div>
      {orders.length > 0 && <h2 className="title mt-5 text-xl">Your order</h2>}
      {orders.length > 0 && (
        <ul className="mt-3 grid gap-3">
          {orders.map((order) => {
            const { text, Icon } = SAYS[order.state];
            return (
              <li key={order.id} className="card p-4">
                <p className="mb-2 flex items-center gap-2 font-bold"><Icon aria-hidden className="size-5 shrink-0" />{text}</p>
                <Lines lines={order.lines} />
                {order.note && <p className="mt-1 break-words text-quiet">Note: {order.note}</p>}
                {order.state === "New" && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => run(async () => {
                      if (!(await cancel(order.id))) return;
                      // Back into the basket, on top of anything picked since.
                      setBasket((now) => order.lines.reduce((all, l) => ({ ...all, [l.id]: (all[l.id] ?? 0) + l.qty }), now));
                      setNote(order.note);
                    })}>Change it</button>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => run(() => cancel(order.id))}>Cancel it</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {served.length > 0 && (
        <details className="card mt-3 px-4 open:pb-4">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 font-bold"><span>Bill so far</span><span className="text-sm font-semibold underline underline-offset-4">Show</span></summary>
          <BillLines lines={merge(served.flatMap((o) => o.lines))} gst={view?.gst ?? false} service={view?.service ?? false} />
          <p className="mt-2 text-sm text-quiet">Pay the staff in cash, or scan the UPI code they show you.</p>
        </details>
      )}
      {served.length > 0 && (asked
        ? <p role="status" className="mt-3 flex items-center gap-2 font-semibold"><Check aria-hidden className="size-5" />The staff know you want the bill</p>
        : <button type="button" className="btn btn-outline mt-3 w-full" disabled={busy} onClick={() => run(ask)}><ReceiptIndianRupee aria-hidden className="size-4" />Ask for the bill</button>)}
      {orders.length > 0 && <h2 className="title mt-8 text-xl">Add more</h2>}
      <Picker menu={menu} basket={basket} onChange={setBasket} />
      <label className="label mt-5">Note for the kitchen (optional)<input className="field" value={note} maxLength={MAX_NOTE} placeholder="Less spicy" onChange={(e) => setNote(e.target.value)} /></label>
      {picked.length > 0 && (
        <MainAction>
          <button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={busy} onClick={() => run(async () => {
            if (!(await send(Object.fromEntries(picked.map((l) => [l.id, l.qty])), note.trim()))) return;
            setBasket({});
            setNote("");
            window.scrollTo(0, 0);
          })}>{busy ? "Sending…" : `Send ${count(picked)} ${count(picked) === 1 ? "item" : "items"}, ${inr(sum(picked))}`}</button>
        </MainAction>
      )}
    </div>
  );
}

/** The customer's page tried out on the cafe's own device. */
export function HereTable({ cafe, table, name }: { cafe: Cafe; table: number; name: string }) {
  return (
    <Table
      name={name} table={table} menu={cafe.menu} orders={ticketsAt(cafe, table)} view={viewOf(cafe, table)} asked={cafe.asks.some((a) => a.table === table)}
      send={async (basket, note) => { store.update((now) => addTicket(now, table, pick(now.menu, basket), note, "New")); return true; }}
      cancel={async (id) => {
        const ticket = cafe.tickets.find((t) => t.id === id);
        if (ticket?.state !== "New" || ticket.online) return false;
        store.update((now) => putTicket(now, { ...ticket, lines: [] }));
        return true;
      }}
      ask={async () => store.update((now) => ({ ...now, asks: [...now.asks, { table, online: false }] }))}
    />
  );
}

const seatKey = (seat: string) => `bistro-beep-seat-${seat}`;
/** Kept on this phone, so its own bill opens again after the table has new guests. */
function remembered(seat: string): string | null {
  try { return localStorage.getItem(seatKey(seat)); } catch { return null; }
}
function remember(seat: string, visit: string) {
  try { localStorage.setItem(seatKey(seat), visit); } catch { /* Storage is blocked, so the page works until it closes. */ }
}

/** The page behind a table's QR code. */
export function PhoneTable({ seat, showToast }: { seat: string; showToast: Toast }) {
  const [token, setToken] = useState<string | null>(null);
  const [visit, setVisit] = useState<Visit | "loading" | "gone" | "offline">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    async function enter() {
      // A damaged link has no valid token, and the database would refuse it.
      if (!isToken(seat)) return setVisit("gone");
      try {
        const before = remembered(seat);
        const again = before ? await readVisit(before) : null;
        const mine = again ? before : await sit(seat);
        const found = again ?? (mine ? await readVisit(mine) : null);
        if (left) return;
        setToken(mine);
        setVisit(found ?? "gone");
      } catch {
        if (!left) setVisit("offline");
      }
    }
    void enter();
    return () => { left = true; };
  }, [seat, attempt]);

  const refresh = async () => { if (token) setVisit((await readVisit(token)) ?? "gone"); };
  const check = useEffectEvent(() => {
    // A missed check is harmless: the next one catches up.
    if (!document.hidden) refresh().catch(() => {});
  });
  const open = typeof visit === "object" && visit.open;
  useEffect(() => {
    if (!open) return;
    const look = () => check();
    const timer = setInterval(look, 3000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [open]);

  if (visit === "loading") return <p className="py-8 text-center">Opening the menu…</p>;
  if (visit === "gone" || (visit !== "offline" && !token)) return <Notice title="This table code has closed" text="Codes in this demo work for 24 hours. Please ask the staff to take your order." />;
  if (visit === "offline")
    return <Notice title="The menu didn't load" text="Check your signal, then try again."><button type="button" className="btn btn-primary mt-4" onClick={() => { setVisit("loading"); setAttempt(attempt + 1); }}>Try again</button></Notice>;

  const { view } = visit;
  if (!visit.open)
    return (
      <div className="mx-auto max-w-md">
        <h1 className="mb-3 text-2xl">{view?.paid ? "Paid. Thank you!" : "This order is closed"}</h1>
        {view?.paid && <div className="card p-4"><PaidBill name={visit.name} bill={{ ...view.paid, table: visit.table, lines: merge(view.tickets.flatMap((t) => t.lines)), gst: view.gst, service: view.service }} /></div>}
        <button type="button" className="btn btn-outline mt-4 w-full" onClick={async () => {
          try {
            const next = await sit(seat);
            if (!next) return setVisit("gone");
            remember(seat, next);
            setVisit("loading");
            setAttempt(attempt + 1);
          } catch { showToast("No signal. Please try again."); }
        }}>Start a new order</button>
      </div>
    );

  /** Runs one request, shows its result, and says so when there is no signal. */
  async function tell(work: () => Promise<string | null>): Promise<boolean> {
    try {
      const problem = await work();
      await refresh().catch(() => {});
      if (problem) showToast(problem);
      return !problem;
    } catch {
      showToast("No signal. Please try again.");
      return false;
    }
  }
  const shown: Shown[] = [
    ...(view?.tickets ?? []),
    ...visit.orders.map((o) => ({ id: o.id, lines: o.lines, note: o.note, state: o.state === "new" ? "New" as const : "Declined" as const })),
  ];
  return (
    <Table
      name={visit.name} table={visit.table} menu={visit.menu} orders={shown} view={view} asked={visit.asked}
      send={(basket, note) => tell(async () => {
        remember(seat, token!);
        const result = await sendOrder(token!, basket, note);
        return result === "ok" ? null : result === "changed" ? "Something you picked has just sold out. Please check your order." : result === "busy" ? "Please wait until the staff accept your earlier orders." : "This order is closed. Please ask the staff.";
      })}
      cancel={(id) => tell(async () => ((await cancelOrder(token!, id)) ? null : "The cafe has already answered this order. Please ask the staff."))}
      ask={async () => { await tell(async () => ((await askForBill(token!)) === true ? null : "This order is closed. Please ask the staff.")); }}
    />
  );
}
