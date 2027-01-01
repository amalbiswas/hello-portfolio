import { Minus, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { GROUPS, MAX_LINES, MAX_QTY, SERVICE, GST } from "./config";
import { billNo, minutesSince, totals, type Bill, type Item, type Line, type TableState } from "./logic";

export const LOOKS: Record<TableState, string> = {
  "New order": "border-brand bg-brand text-on-brand",
  "Wants the bill": "border-[#8eabd6] bg-[#e4ecf8] text-[#1b3d70]",
  Eating: "border-[#8fbf9d] bg-[#e7f2ea] text-[#1d5130]",
  Cooking: "border-[#dcb65a] bg-[#fdf0cf] text-[#614300]",
  Free: "border-line bg-surface text-quiet",
};

export const clock = (at: string) => `${formatDate(todayInIndia(new Date(at)))}, ${formatTime(timeInIndia(new Date(at)))}`;

/** The time now, moving on by itself so that waiting times stay right. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function waited(at: string, now: number): string {
  const minutes = minutesSince(at, now);
  return minutes < 1 ? "Just now" : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="card mx-auto max-w-md p-6 text-center"><h1 className="text-2xl">{title}</h1><p className="mt-2 text-quiet">{text}</p>{children}</div>;
}

export function Stepper({ name, qty, onChange }: { name: string; qty: number; onChange: (qty: number) => void }) {
  const button = "grid size-11 place-items-center rounded-(--control-radius) hover:bg-ink/10 disabled:opacity-40";
  return (
    <span className="flex shrink-0 items-center rounded-(--control-radius) border border-edge bg-surface">
      <button type="button" className={button} aria-label={`One ${name} less`} onClick={() => onChange(qty - 1)}><Minus aria-hidden className="size-4" /></button>
      <span className="min-w-6 text-center font-bold" aria-live="polite">{qty}</span>
      <button type="button" className={button} aria-label={`One ${name} more`} disabled={qty >= MAX_QTY} onClick={() => onChange(qty + 1)}><Plus aria-hidden className="size-4" /></button>
    </span>
  );
}

/** The menu with a quantity for each item, for a customer or a waiter. */
export function Picker({ menu, basket, onChange }: { menu: Item[]; basket: Record<number, number>; onChange: (basket: Record<number, number>) => void }) {
  const full = Object.values(basket).filter((qty) => qty > 0).length >= MAX_LINES;
  return GROUPS.map((group) => {
    const items = menu.filter((i) => i.group === group);
    return items.length > 0 && (
      <section key={group} aria-labelledby={`group-${group}`} className="mt-5">
        <h2 id={`group-${group}`} className="title text-lg">{group}</h2>
        <ul className="mt-1 divide-y divide-line border-y border-line">
          {items.map((item) => {
            const qty = basket[item.id] ?? 0;
            return (
              <li key={item.id} className="flex min-h-16 items-center justify-between gap-3 py-2">
                <span className={`min-w-0 break-words ${item.soldOut ? "text-quiet" : ""}`}><strong className="font-semibold">{item.name}</strong><span className="block text-quiet">{item.soldOut ? "Sold out today" : inr(item.price)}</span></span>
                {!item.soldOut && (qty > 0
                  ? <Stepper name={item.name} qty={qty} onChange={(next) => onChange({ ...basket, [item.id]: next })} />
                  : <button type="button" className="btn btn-outline min-w-20" disabled={full} aria-label={`Add ${item.name}`} onClick={() => onChange({ ...basket, [item.id]: 1 })}>Add</button>)}
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}

export const Lines = ({ lines }: { lines: Line[] }) => <ul>{lines.map((l, i) => <li key={i} className="break-words"><strong className="font-bold">{l.qty} ×</strong> {l.name}</li>)}</ul>;

export function BillLines({ lines, gst, service }: { lines: Line[]; gst: boolean; service: boolean }) {
  const t = totals(lines, gst, service);
  const money = (amount: number) => amount.toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });
  const rows: [string, number][] = [
    ...lines.map((l): [string, number] => [`${l.qty} × ${l.name}`, l.price * l.qty]),
    ...(service ? [[`Service charge ${SERVICE}%, as agreed`, t.service] as [string, number]] : []),
    ...(gst ? [[`CGST ${GST / 2}%`, t.half], [`SGST ${GST / 2}%`, t.half]] as [string, number][] : []),
    ...(t.round ? [["Round off", t.round] as [string, number]] : []),
  ];
  return (
    <dl>
      {rows.map(([name, amount], i) => <div key={i} className="flex justify-between gap-4 border-b border-line py-2"><dt className="min-w-0 break-words">{name}</dt><dd className="shrink-0">{money(amount)}</dd></div>)}
      <div className="flex justify-between gap-4 pt-3 text-2xl font-bold"><dt>Total</dt><dd>{inr(t.total)}</dd></div>
    </dl>
  );
}

export function PaidBill({ bill, name, gstin }: { bill: Bill; name: string; gstin?: string }) {
  return (
    <div>
      <p className="text-lg font-bold">{name}</p>
      <p className="mb-2 text-sm text-quiet">Bill {billNo(bill.no)}, table {bill.table}, {clock(bill.at)}{gstin && bill.gst && <span className="block">GSTIN {gstin}</span>}</p>
      <BillLines lines={bill.lines} gst={bill.gst} service={bill.service} />
      <p className="mt-1 text-quiet">Paid by {bill.paid === "Cash" ? "cash" : "UPI"}. Sample bill only.</p>
    </div>
  );
}
