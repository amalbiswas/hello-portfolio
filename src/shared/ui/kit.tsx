"use client";

import { Inbox, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Brand } from "../brand";
import { addDays, formatDate } from "../format";

export function DemoShell({ brand, trade, fonts, tagline, controls, onSample, children }: {
  brand: Brand;
  /** Picks the look in the demo's theme.css. */
  trade: string;
  /** Class names from next/font. */
  fonts: string;
  tagline: string;
  controls?: ReactNode;
  /** Left out on pages a customer opens. */
  onSample?: () => void;
  children: ReactNode;
}) {
  return (
    <div
      data-trade={trade}
      style={{ "--brand-primary": brand.primaryColor, "--brand-accent": brand.accentColor } as CSSProperties}
      className={`trade flex min-h-dvh flex-col bg-canvas text-ink print:bg-white ${fonts}`}
    >
      <header className="masthead print:hidden">
        <div className="mx-auto flex max-w-[120rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 lg:px-8">
          <span className="logo grid size-11 shrink-0 place-items-center text-base font-extrabold">{brand.logoMark}</span>
          <div className="mr-auto min-w-0 flex-1 basis-44">
            <p className="display text-xl leading-tight lg:text-2xl">{brand.companyName}</p>
            <p className="text-sm">{tagline}</p>
          </div>
          {controls}
        </div>
      </header>
      <div className="border-b border-line bg-surface text-quiet print:hidden">
          <div className="mx-auto flex max-w-[120rem] items-center justify-between gap-3 px-4 py-1 text-sm lg:px-8">
            <p>Demo with made-up data. Please don&apos;t enter real customer details.</p>
            {onSample && <button type="button" onClick={onSample} className="-mr-2 inline-flex min-h-11 shrink-0 items-center gap-2 px-2 font-semibold underline underline-offset-4 hover:decoration-2">
              <RotateCcw aria-hidden className="size-4" />
              <span><span className="max-sm:sr-only">Load </span>Sample <span className="max-sm:sr-only">Data</span></span>
            </button>}
          </div>
      </div>
      <main className="mx-auto w-full max-w-[120rem] flex-1 px-4 py-5 lg:px-8 lg:py-7 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}

export function Segmented<T extends string>({ label, options, value, onChange, onDark = false }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  onDark?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={`flex rounded-(--control-radius) p-1 max-sm:w-full ${onDark ? "bg-black/65" : "bg-ink/10"}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 flex-1 rounded-[calc(var(--control-radius)-2px)] px-4 text-sm font-semibold whitespace-nowrap aria-pressed:bg-white aria-pressed:text-[#0f172a] ${
            onDark ? "text-white hover:bg-white/15" : "text-quiet hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** The next seven days as buttons. */
export function DayStrip({ today, value, onChange }: { today: string; value: string; onChange: (day: string) => void }) {
  return (
    <div role="group" aria-label="Day" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1">
      {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => (
        <button
          key={d} type="button" aria-pressed={value === d} aria-label={formatDate(d)} onClick={() => onChange(d)}
          className="card grid min-w-16 shrink-0 justify-items-center px-3 py-2 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
        >
          <span className="text-sm">{new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</span>
          <span className="font-extrabold">{formatDate(d).slice(0, 5)}</span>
        </button>
      ))}
    </div>
  );
}

/** A clickable summary number that filters the list below it. */
export function Kpi({ label, value, active, onClick, tone }: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
  tone: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="card flex flex-col items-start p-4 text-left hover:border-ink aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand"
    >
      <span className={`display text-3xl leading-none ${tone}`}>{value}</span>
      <span className="mt-2 text-sm font-medium text-quiet">{label}</span>
    </button>
  );
}

export function EmptyState({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  return (
    <div className="card grid justify-items-center gap-3 px-6 py-12 text-center">
      <Inbox aria-hidden className="size-10 text-quiet" />
      <p className="text-quiet">{text}</p>
      {action && <button type="button" className="btn btn-primary" onClick={onAction}>{action}</button>}
    </div>
  );
}

/** Escape closes a native dialog. A click on the dialog itself is a click on its backdrop. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) ref.current.close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-(--radius) border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-slate-900/60"
    >
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid size-11 place-items-center rounded-lg hover:bg-ink/10">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function useToast(): [ReactNode, (text: string, undo?: () => void) => void] {
  const [{ text, undo }, setToast] = useState<{ text: string; undo?: () => void }>({ text: "" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((message: string, takeBack?: () => void) => {
    clearTimeout(timer.current);
    setToast({ text: message, undo: takeBack });
    timer.current = setTimeout(() => setToast({ text: "" }), takeBack ? 10000 : 4000);
  }, []);
  return [
    <div key="toast" role="status" className="pointer-events-none fixed inset-x-4 bottom-(--toast-bottom,8rem) z-50 flex justify-center print:hidden">
      {text && (
        <div className="flex items-center gap-2 rounded-(--control-radius) border border-white/25 bg-[#0f172a] px-4 text-sm font-semibold text-white shadow-lg">
          <p className="py-3">{text}</p>
          {undo && <button type="button" className="pointer-events-auto -mr-3 min-h-11 px-3 underline underline-offset-4 hover:decoration-2" onClick={() => { undo(); setToast({ text: "" }); }}>Undo</button>}
        </div>
      )}
    </div>,
    show,
  ];
}
