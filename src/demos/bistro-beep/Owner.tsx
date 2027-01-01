"use client";

import { ArrowLeft, Copy, ExternalLink, Pencil, Plus, Printer } from "lucide-react";
import { useState, type FormEvent } from "react";
import { inr } from "@/shared/format";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { GROUPS, GST, MAX_ITEMS, MAX_NAME, MAX_PRICE, MAX_TABLES, type defaultConfig } from "./config";
import { Dish } from "./food";
import { billNo, billsToday, shareOpen, stateOf, totalOf, type Bill, type Cafe, type Item } from "./logic";
import { clock, PaidBill } from "./parts";
import { closeCafe, openCafe } from "./shared";
import { store, type Toast } from "./store";

type Props = { cafe: Cafe; config: typeof defaultConfig; showToast: Toast };

export function Menu({ cafe, showToast }: Omit<Props, "config">) {
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const change = (menu: Item[]) => store.update((c) => ({ ...c, menu }));
  const room = cafe.menu.length < MAX_ITEMS;
  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-start justify-between gap-3">
        <div><h1 className="text-2xl leading-tight lg:text-3xl">Menu and prices</h1><p className="text-quiet">A new price counts from the next order.</p></div>
        {room && <button type="button" className="btn btn-primary shrink-0" onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" />Add</button>}
      </div>
      {GROUPS.map((group) => {
        const items = cafe.menu.filter((i) => i.group === group);
        return items.length > 0 && (
          <section key={group} aria-labelledby={`menu-${group}`} className="mt-5">
            <h2 id={`menu-${group}`} className="title text-lg">{group}</h2>
            <ul className="mt-1 divide-y divide-line border-y border-line">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-2 py-1.5">
                  <button type="button" className="group flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Change ${item.name}, ${inr(item.price)}`} onClick={() => setEditing(item)}>
                    <Dish name={item.name} className="size-14 shrink-0 rounded-(--control-radius)" /><span className="min-w-0 flex-1 font-semibold break-words group-hover:underline">{item.name}<span className="block font-normal text-quiet">{inr(item.price)}</span></span><Pencil aria-hidden className="size-4 shrink-0 text-quiet" />
                  </button>
                  <button type="button" aria-pressed={item.soldOut} className="btn btn-outline shrink-0 px-3 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white" aria-label={`${item.name} is sold out today`} onClick={() => change(cafe.menu.map((i) => (i.id === item.id ? { ...i, soldOut: !i.soldOut } : i)))}>Sold out</button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section aria-labelledby="gst" className="mt-8 border-t border-line pt-5">
        <h2 id="gst" className="title text-lg">GST on the bill</h2>
        <label className="mt-1 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-(--brand-primary)" checked={cafe.gst} onChange={() => store.update((c) => ({ ...c, gst: !c.gst }))} />Add {GST}% GST, as CGST and SGST</label>
        <p className="text-sm text-quiet">Your CA can tell you which applies to your cafe. Bills already paid don&apos;t change.</p>
      </section>
      {editing && <ItemForm item={editing === "new" ? null : editing} menu={cafe.menu} close={() => setEditing(null)} save={(menu, text) => { const before = cafe.menu; change(menu); showToast(text, () => change(before)); }} />}
    </div>
  );
}

function ItemForm({ item, menu, close, save }: { item: Item | null; menu: Item[]; close: () => void; save: (menu: Item[], text: string) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: Item = { id: item?.id ?? Math.max(0, ...menu.map((i) => i.id)) + 1, name: String(form.get("name")).trim(), price: Number(form.get("price")), group: String(form.get("group")), soldOut: item?.soldOut ?? false };
    save(item ? menu.map((i) => (i.id === item.id ? next : i)) : [...menu, next], `${next.name} saved`);
    close();
  }
  return (
    <Modal title={item ? `Change ${item.name}` : "New item"} onClose={close}>
      <form onSubmit={submit} className="grid gap-4">
        <label className="label">Name<input className="field" name="name" required maxLength={MAX_NAME} pattern=".*\S.*" title="Please fill this in" defaultValue={item?.name} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="label">Price (₹)<input className="field" name="price" type="number" inputMode="decimal" min="1" max={MAX_PRICE} step="0.5" required defaultValue={item?.price} /></label>
          <label className="label">Group<select className="field" name="group" defaultValue={item?.group}>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></label>
        </div>
        <button className="btn btn-primary min-h-12">Save</button>
      </form>
      {item && menu.length > 1 && <button type="button" className="btn mt-2 w-full text-late hover:bg-ink/10" onClick={() => { save(menu.filter((i) => i.id !== item.id), `${item.name} removed`); close(); }}>Remove from the menu</button>}
    </Modal>
  );
}

export function Sales({ cafe, config }: Omit<Props, "showToast">) {
  const [open, setOpen] = useState<Bill | null>(null);
  const bills = billsToday(cafe);
  const total = (way?: Bill["paid"]) => bills.filter((b) => !way || b.paid === way).reduce((all, b) => all + totalOf(b), 0);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl leading-tight lg:text-3xl">{inr(total())} taken today</h1>
      <p className="text-quiet">{inr(total("Cash"))} in cash and {inr(total("UPI"))} by UPI</p>
      {bills.length === 0 ? <div className="mt-4"><EmptyState text="Paid bills come here." /></div> : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {bills.map((bill) => (
            <li key={bill.no}><button type="button" className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left hover:bg-ink/5" onClick={() => setOpen(bill)}>
              <span><strong className="font-semibold">{billNo(bill.no)}</strong><span className="block text-quiet">Table {bill.table}, {clock(bill.at)}</span></span><span className="text-right"><strong className="text-lg font-bold">{inr(totalOf(bill))}</strong><span className="block text-quiet">{bill.paid}</span></span>
            </button></li>
          ))}
        </ul>
      )}
      {open && <Modal title={`Bill ${billNo(open.no)}`} onClose={() => setOpen(null)}><PaidBill bill={open} name={config.companyName} gstin={config.gstin} /></Modal>}
    </div>
  );
}

/** One QR code for each table. Scanning it opens the menu on the customer's phone. */
export function Codes({ cafe, config, showToast }: Props) {
  const [busy, setBusy] = useState(false);
  const share = shareOpen(cafe) ? cafe.share : null;
  const least = Math.max(1, ...Array.from({ length: cafe.tables }, (_, i) => i + 1).filter((t) => stateOf(cafe, t) !== "Free"));
  const link = (seat: string) => `${window.location.origin}${window.location.pathname}#order/${seat}`;

  async function open() {
    setBusy(true);
    try {
      const made = await openCafe(config.companyName, cafe);
      store.update((c) => ({ ...c, share: { ...made, at: new Date().toISOString() } }));
    } catch {
      showToast("The codes couldn't be made. Check your signal, then try again.");
    }
    setBusy(false);
  }

  async function stop() {
    if (!share) return;
    setBusy(true);
    try {
      await closeCafe(share.staff);
      store.update((c) => ({ ...c, share: null, tickets: c.tickets.filter((t) => !t.online || t.state !== "New"), asks: c.asks.filter((a) => !a.online) }));
      showToast("The table codes have stopped working");
    } catch {
      showToast("No signal. The codes still work, so please try again.");
    }
    setBusy(false);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Link copied");
    } catch {
      showToast("Copying is blocked here. Use Open instead.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <a href="#" className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10 print:hidden"><ArrowLeft aria-hidden className="size-4" />All tables</a>
      <h1 className="text-2xl leading-tight lg:text-3xl print:hidden">{share ? "Scan a code to order" : "Let customers order from their phones"}</h1>
      {!share ? (
        <div className="max-w-xl">
          <p className="mt-2">Each table gets its own QR code. A customer scans it, and the order comes to your Tables screen for you to accept.</p>
          <p className="mt-2 text-quiet">This keeps the sample menu and orders online for about 24 hours. Please don&apos;t type real customer details.</p>
          <label className="label mt-4 max-w-40">Number of tables<select className="field" value={cafe.tables} onChange={(e) => store.update((c) => ({ ...c, tables: Number(e.target.value) }))}>{Array.from({ length: MAX_TABLES - least + 1 }, (_, i) => least + i).map((n) => <option key={n}>{n}</option>)}</select></label>
          <button type="button" className="btn btn-primary mt-4 min-h-12 w-full text-base sm:w-auto" disabled={busy} onClick={open}>{busy ? "Making the codes…" : `Make ${cafe.tables} table codes`}</button>
        </div>
      ) : (
        <>
          <p className="mt-1 max-w-prose text-quiet print:hidden">Use your phone&apos;s camera. Keep this app open here, because orders arrive on this device. The codes work for 24 hours.</p>
          <div className="mt-3 flex flex-wrap gap-2 print:hidden">
            <button type="button" className="btn btn-outline" onClick={() => window.print()}><Printer aria-hidden className="size-4" />Print the codes</button>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={stop}>Stop phone orders</button>
          </div>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-3">
            {share.seats.map((seat, i) => (
              <li key={seat} className="card break-inside-avoid p-4 text-center">
                <h2 className="title mb-2 text-xl">Table {i + 1}</h2>
                <QrCode text={link(seat)} label={`QR code that opens the menu for table ${i + 1}`} />
                <div className="mt-3 grid grid-cols-2 gap-2 print:hidden">
                  <button type="button" className="btn btn-outline px-2" aria-label={`Copy the link for table ${i + 1}`} onClick={() => copy(link(seat))}><Copy aria-hidden className="size-4" />Copy</button>
                  <a className="btn btn-outline px-2" target="_blank" rel="noreferrer" href={link(seat)} aria-label={`Open the menu for table ${i + 1}`}><ExternalLink aria-hidden className="size-4" />Open</a>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
