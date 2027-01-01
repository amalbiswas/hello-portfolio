"use client";

import { ArrowLeftRight, EllipsisVertical, RotateCcw, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Brand } from "../brand";
import { useHash } from "../localStore";
import { Modal } from "./kit";

export type Tab = {
  /** The part of the address after the demo: "" or "#times". */
  hash: string;
  label: string;
  icon: LucideIcon;
  /** For a place that a laptop already shows beside another one. */
  phoneOnly?: boolean;
};

/** One slim bar on top, with the app's places at the bottom of a phone and in the bar on a laptop. */
export function AppShell({ name, brand, trade, fonts, tabs = [], at, other, viewAs, extra, onSample, children }: {
  /** The app's own name, set in its theme's lettering in place of the logo tile. */
  name?: string;
  brand: Brand;
  /** The demo's slug. It also picks the look in the demo's theme.css. */
  trade: string;
  /** Class names from next/font. */
  fonts: string;
  tabs?: Tab[];
  /** The tab to mark when the address is inside a place, such as one order. */
  at?: string;
  /** The other person's screen, such as the patient's. */
  other?: { label: string; hash: string };
  /** For more than two sides: everyone whose screens can be looked at. */
  viewAs?: { hash: string; options: { label: string; hash: string }[] };
  /** One more choice in the menu. */
  extra?: { label: string; act: () => void };
  /** Left out on a page that a customer opens from a link. */
  onSample?: () => void;
  children: ReactNode;
}) {
  const hash = useHash();
  const [menu, setMenu] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [hash]);

  return (
    <div
      data-trade={trade}
      data-shell="slim"
      style={{ "--brand-primary": brand.primaryColor, "--brand-accent": brand.accentColor, "--tabs": tabs.length ? "4rem" : "0rem", "--toast-bottom": "calc(var(--tabs) + 5.5rem)" } as CSSProperties}
      className={`trade flex min-h-dvh flex-col bg-canvas text-ink print:bg-white ${fonts}`}
    >
      <header className="sticky top-0 z-30 border-b border-line bg-(--bar) text-(--bar-ink) print:hidden">
        <div className="mx-auto flex h-14 max-w-[120rem] items-center gap-3 px-3 lg:px-8">
          {!name && <span className="grid size-10 shrink-0 place-items-center rounded-(--control-radius) bg-brand font-extrabold text-on-brand">{brand.logoMark}</span>}
          <div className="min-w-0 flex-1 leading-tight">
            <p className={`display truncate ${name ? "wordmark" : ""}`}>{name ?? brand.companyName}</p>
            <p className="truncate text-sm text-(--bar-quiet)">{name ? `${brand.companyName} demo` : "Sample data"}</p>
          </div>
          {tabs.length > 0 && (
            <nav aria-label="Places" className="flex gap-1 self-stretch max-lg:hidden">
              {tabs.filter((tab) => !tab.phoneOnly).map(({ hash: to, label, icon: Icon }) => (
                <a key={to} href={to || "#"} aria-current={(at ?? hash) === to ? "page" : undefined} className="flex items-center gap-2 border-b-3 border-transparent px-4 font-semibold text-(--bar-quiet) hover:text-(--bar-ink) aria-[current]:border-(--mark,var(--brand-primary)) aria-[current]:text-(--bar-ink)">
                  <Icon aria-hidden className="size-5" />{label}
                </a>
              ))}
            </nav>
          )}
          {other && <a href={other.hash || "#"} className="btn btn-outline px-3" aria-label={`${other.label}'s screen`}><ArrowLeftRight aria-hidden className="size-4 max-[23.5rem]:hidden" />{other.label}</a>}
          {viewAs && (
            <select aria-label="View as" className="field mt-0 w-auto shrink-0 font-semibold" value={viewAs.hash} onChange={(e) => { window.location.hash = e.target.value; }}>
              {viewAs.options.map((o) => <option key={o.hash} value={o.hash}>{o.label}</option>)}
            </select>
          )}
          <button type="button" aria-label="Menu" aria-haspopup="dialog" className="-mx-2 grid size-11 shrink-0 place-items-center rounded-(--control-radius) hover:bg-current/15" onClick={() => setMenu(true)}>
            <EllipsisVertical aria-hidden className="size-5" />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[120rem] flex-1 px-4 py-4 max-lg:tall:has-data-main-action:pb-28 lg:px-8 lg:py-7 print:max-w-none print:p-0">{children}</main>

      {tabs.length > 0 && (
        <nav aria-label="Places" className="bottom-0 z-30 flex h-16 tall:sticky border-t border-line bg-surface lg:hidden print:hidden">
          {tabs.map(({ hash: to, label, icon: Icon }) => (
            <a key={to} href={to || "#"} aria-current={(at ?? hash) === to ? "page" : undefined} className="-mt-px flex flex-1 flex-col items-center justify-center gap-1 border-t-3 border-transparent text-sm font-semibold text-quiet aria-[current]:border-brand aria-[current]:text-ink">
              <Icon aria-hidden className="size-5" />{label}
            </a>
          ))}
        </nav>
      )}

      {menu && (
        <Modal title="About this demo" onClose={() => setMenu(false)}>
          <p className="text-quiet">Everything here is made up. Please don&apos;t enter real customer details.</p>
          {extra && <button type="button" className="btn btn-outline mt-4 w-full" onClick={() => { extra.act(); setMenu(false); }}>{extra.label}</button>}
          {onSample && <button type="button" className={`btn btn-outline w-full ${extra ? "mt-2" : "mt-4"}`} onClick={() => { onSample(); setMenu(false); }}><RotateCcw aria-hidden className="size-4" />Start again with sample data</button>}
          {!process.env.NEXT_PUBLIC_STANDALONE_DEMO && (
            <>
              <Link href={`/apps/${trade}`} className="btn btn-outline mt-2 w-full">Read about this app</Link>
              <Link href={`/apps/${trade}#talk`} className="btn btn-outline mt-2 w-full">Get this for your business</Link>
              <Link href="/" className="btn btn-outline mt-2 w-full">See all apps</Link>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

/** The screen's one main button: fixed above the bottom menu on a phone, in its place on the page on a laptop. */
export function MainAction({ children }: { children: ReactNode }) {
  return <div data-main-action className="mt-3 max-lg:tall:fixed max-lg:tall:inset-x-0 max-lg:tall:bottom-(--tabs) max-lg:tall:z-20 max-lg:tall:mt-0 max-lg:tall:border-t max-lg:tall:border-line max-lg:tall:bg-surface max-lg:tall:px-4 max-lg:tall:py-2.5 print:hidden">{children}</div>;
}
