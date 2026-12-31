import type { Load, Status } from "./logic";

export const TONES: Record<Status, { pill: string; bar: string }> = {
  "Ready to bill": { pill: "bg-emerald-100 text-emerald-900", bar: "bg-[#4ade80]" },
  "Needs a call": { pill: "bg-red-100 text-red-900", bar: "bg-[#f87171]" },
  "Waiting for proof": { pill: "bg-orange-100 text-orange-950", bar: "bg-[#fb923c]" },
  Billed: { pill: "bg-zinc-200 text-zinc-800", bar: "" },
};

/** Where the goods go. The road is solid once they have arrived. */
export function Route({ load, done, className = "text-lg" }: { load: Load; done: boolean; className?: string }) {
  return (
    <span className={`flex min-w-0 items-center gap-2 font-bold ${className}`}>
      <span className="min-w-0 break-words">{load.origin}</span>
      <span className="sr-only">to</span>
      <span aria-hidden className="flex min-w-5 flex-1 items-center">
        <span className="size-2.5 shrink-0 rounded-full border-2 border-current" />
        <span className={`flex-1 border-t-3 ${done ? "border-current" : "border-dashed border-brand"}`} />
        <span className={`size-2.5 shrink-0 rounded-full border-2 border-current ${done ? "bg-current" : ""}`} />
      </span>
      <span className="min-w-0 break-words">{load.destination}</span>
    </span>
  );
}

export function Signature({ path }: { path: string }) {
  return <svg role="img" aria-label="Receiver's signature" viewBox="0 0 300 110" className="h-24 w-full max-w-72"><path d={path} className="fill-none stroke-ink stroke-3 [stroke-linecap:round] [stroke-linejoin:round]" /></svg>;
}

export function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <h1 className="text-2xl">{title}</h1>
      <p className="mt-2 text-quiet">{text}</p>
      {children}
    </div>
  );
}
