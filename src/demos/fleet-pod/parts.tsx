import { Check, Play } from "lucide-react";
import type { Status } from "./logic";

export const TONES: Record<Status, string> = { "Ready to bill": "text-good", "Needs a call": "text-late", "Waiting for proof": "text-warn", Billed: "text-quiet" };

/** The trip as stops on a road: green once passed, orange for where it is held up. */
export function Stops({ stops }: { stops: { name: string; text: string; state: "done" | "now" | "next"; late?: boolean }[] }) {
  return (
    <ol>
      {stops.map(({ name, text, state, late }, i) => (
        <li key={name} aria-current={state === "now" ? "step" : undefined} className="relative flex min-h-16 gap-3 last:min-h-0">
          {i < stops.length - 1 && <span aria-hidden className={`absolute top-7 bottom-0 left-3 w-1 ${state === "done" ? "bg-good" : "bg-line"}`} />}
          <span aria-hidden className={`relative grid size-7 shrink-0 place-items-center rounded-full ${state === "done" ? "bg-good text-white" : state === "now" ? "bg-brand text-white" : "border-3 border-edge bg-surface"}`}>{state === "done" ? <Check className="size-4" strokeWidth={3} /> : state === "now" && <Play className="size-3.5 fill-current" />}</span>
          <span className="min-w-0 leading-tight"><strong className="block text-lg leading-7 font-bold">{name}</strong><span className={`block break-words ${late ? "font-semibold text-late" : "text-quiet"}`}>{text}</span></span>
        </li>
      ))}
    </ol>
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
