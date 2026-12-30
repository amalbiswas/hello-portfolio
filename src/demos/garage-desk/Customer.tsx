"use client";

import { Check, CircleCheck, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { inr } from "@/shared/format";
import { CORNERS } from "./config";
import type { Damage } from "./logic";
import { BillTotal, CarMap, Plate } from "./parts";
import { readEstimates, sendAnswer, type Estimate } from "./shared";

/** The page a customer opens from the link, on any phone. */
export function SharedEstimate({ token, garage }: { token: string; garage: string }) {
  const [estimate, setEstimate] = useState<Estimate | "loading" | "gone" | "offline">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    const show = (value: Estimate | "gone" | "offline") => !left && setEstimate(value);
    // A damaged link has no valid token, and the database would refuse it.
    const load = /^[0-9a-f-]{36}$/.test(token) ? readEstimates([token]) : Promise.resolve([]);
    load.then((rows) => show(rows[0] ?? "gone"), () => show("offline"));
    return () => { left = true; };
  }, [token, attempt]);

  if (estimate === "loading") return <p className="py-8 text-center">Opening your estimate…</p>;
  if (estimate === "gone")
    return <Notice title="This estimate has closed" text="Estimates stay open for 14 days. Please ask the garage for a new link." />;
  if (estimate === "offline")
    return (
      <Notice title="The estimate didn't load" text="Check your internet connection, then try again.">
        <button type="button" className="btn btn-primary mt-4" onClick={() => { setEstimate("loading"); setAttempt(attempt + 1); }}>Try again</button>
      </Notice>
    );
  return (
    <EstimateAnswer
      key={estimate.token} {...estimate} garage={garage}
      send={async (approved) => {
        await sendAnswer(token, approved);
        // Someone else with the link may have answered first, so show what the garage will see.
        const [saved] = await readEstimates([token]);
        setEstimate(saved ?? "gone");
      }}
    />
  );
}

export function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <h1 className="text-xl font-extrabold">{title}</h1>
      <p className="mt-2 text-quiet">{text}</p>
      {children}
    </div>
  );
}

export function EstimateAnswer({ car, plate, damage, items, approved, garage, send }: {
  car: string;
  plate: string;
  damage: Damage[];
  items: { name: string; price: number }[];
  approved: boolean[] | null;
  garage: string;
  send: (approved: boolean[]) => void | Promise<void>;
}) {
  const [choices, setChoices] = useState<(boolean | null)[]>(items.map(() => null));
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  const shown = approved ?? choices;
  const chosen = items.filter((_, i) => shown[i]);
  const left = choices.filter((c) => c === null).length;
  const marks = damage.flatMap((d, i) => (d === "None" ? [] : [`${CORNERS[i]}: ${d.toLowerCase()}`]));

  async function submit() {
    setState("sending");
    try {
      await send(choices.map(Boolean));
      setState("ready");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      {approved && (
        <div role="status" className="mb-4 flex items-center gap-3 rounded-xl bg-emerald-800 p-4 text-white">
          <CircleCheck aria-hidden className="size-8 shrink-0" />
          <p><strong className="block text-lg font-extrabold">Your answer is with the garage</strong>{chosen.length ? `${garage} will do the work you approved.` : "No work will be done without your approval."}</p>
        </div>
      )}
      <div className="card flex items-center gap-5 p-5">
        <CarMap damage={damage} className="h-36 shrink-0" />
        <div className="min-w-0">
          <h1 className="mb-2 text-2xl font-extrabold tracking-tight break-words">{car}</h1>
          <Plate>{plate}</Plate>
          <p className="mt-3 text-sm text-quiet">{marks.length ? `Marked at check-in. ${marks.join(", ")}.` : "No damage was marked at check-in."}</p>
        </div>
      </div>

      <h2 className="mt-6 text-lg font-bold">{approved ? "Your answer" : "Approve only what you want done"}</h2>
      <ul className="card mt-2 divide-y divide-line">
        {items.map((item, i) => (
          <li key={i} className="p-4">
            <div className="flex justify-between gap-4 font-bold"><span className="min-w-0 break-words">{item.name}</span><span>{inr(item.price)}</span></div>
            {approved ? (
              <p className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${approved[i] ? "text-emerald-800" : "text-quiet"}`}>
                {approved[i] ? <Check aria-hidden className="size-4" /> : <Clock aria-hidden className="size-4" />}{approved[i] ? "Approved" : "Deferred"}
              </p>
            ) : (
              <div role="group" aria-label={item.name} className="mt-3 grid grid-cols-2 gap-2">
                {[true, false].map((yes) => (
                  <button
                    key={String(yes)} type="button" aria-pressed={choices[i] === yes} disabled={state === "sending"}
                    onClick={() => setChoices(choices.map((c, n) => (n === i ? yes : c)))}
                    className={`btn min-h-12 border-slate-300 bg-white text-base hover:border-slate-500 ${yes ? "aria-pressed:border-emerald-800 aria-pressed:bg-emerald-800" : "aria-pressed:border-slate-700 aria-pressed:bg-slate-700"} aria-pressed:text-white`}
                  >
                    {yes ? <Check aria-hidden className="size-4" /> : <Clock aria-hidden className="size-4" />}{yes ? "Approve" : "Defer"}
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="card mt-4 p-4">
        <p className="mb-3 font-bold">{chosen.length} of {items.length} items approved</p>
        <BillTotal items={chosen} />
        {!approved && (
          <>
            <button type="button" className="btn btn-primary mt-4 min-h-12 w-full text-base" disabled={left > 0 || state === "sending"} onClick={submit}>
              {state === "sending" ? "Sending…" : left ? `${left} still to answer` : "Send my answer"}
            </button>
            {state === "failed" && <p role="alert" className="mt-2 text-sm font-medium text-late">Your answer didn&apos;t go through. Check your internet connection and send it again.</p>}
          </>
        )}
      </div>
    </div>
  );
}
