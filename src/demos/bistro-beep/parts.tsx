import { Minus, Plus, Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { GROUPS, MAX_LINES, MAX_QTY, SERVICE, GST } from "./config";
import { Dish } from "./food";
import { billNo, minutesSince, totals, type Bill, type Item, type Line, type TableState } from "./logic";

/** A table's colours: fill, chairs and words. */
export const LOOKS: Record<TableState, string> = {
  "New order": "border-brand bg-brand text-on-brand",
  "Wants the bill": "border-brand bg-[#f6d9cd] text-[#7c2c17]",
  Eating: "border-accent bg-accent text-white",
  Cooking: "border-accent bg-[#e2e6c9] text-[#3d4820]",
  Free: "border-[#d8c8ac] bg-[#f4ebda] text-quiet",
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
  const [group, setGroup] = useState("All");
  const [words, setWords] = useState("");
  const full = Object.values(basket).filter((qty) => qty > 0).length >= MAX_LINES;
  const items = menu.filter((i) => (group === "All" || i.group === group) && i.name.toLowerCase().includes(words.trim().toLowerCase()));
  return (
    <div className="@container mt-4">
      <label className="relative block"><span className="sr-only">Search the menu</span><Search aria-hidden className="absolute top-3 left-3 size-5 text-quiet" /><input type="search" className="field mt-0 pl-10" value={words} placeholder="Search the menu" onChange={(e) => setWords(e.target.value)} /></label>
      <div role="group" aria-label="Part of the menu" className="mt-3 flex flex-wrap gap-2">
        {["All", ...GROUPS].map((name) => <button key={name} type="button" aria-pressed={group === name} className="min-h-11 rounded-full border border-edge bg-surface px-4 font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand" onClick={() => setGroup(name)}>{name}</button>)}
      </div>
      <ul className="mt-4 grid gap-3 @2xl:grid-cols-2">
        {items.map((item) => {
          const qty = basket[item.id] ?? 0;
          return (
            <li key={item.id} className="card flex overflow-hidden">
              <Dish name={item.name} className={`w-28 shrink-0 self-stretch p-1.5 ${item.soldOut ? "opacity-60 grayscale" : ""}`} />
              <div className="min-w-0 flex-1 p-3">
                <p className="flex justify-between gap-2 text-lg leading-tight font-bold"><span className="min-w-0 break-words">{item.name}</span><span>{inr(item.price)}</span></p>
                <div className="mt-2.5 flex min-h-11 items-center">
                  {item.soldOut ? <span className="text-quiet">Sold out today</span> : qty > 0
                    ? <Stepper name={item.name} qty={qty} onChange={(next) => onChange({ ...basket, [item.id]: next })} />
                    : <button type="button" className="btn btn-outline border-brand text-brand" disabled={full} aria-label={`Add ${item.name}`} onClick={() => onChange({ ...basket, [item.id]: 1 })}><Plus aria-hidden className="size-4" />Add</button>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {!items.length && <p className="mt-4 text-quiet">Nothing on the menu matches that.</p>}
    </div>
  );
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
