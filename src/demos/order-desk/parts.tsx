"use client";

import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/shared/ui/kit";
import { STAGES, type Mode } from "./config";
import { missingPapers, moveTo, type Order } from "./logic";

export type Save = (changed: Order, message: string) => void;

export function TextField({ name, label, required = true, autoFocus = false }: {
  name: string;
  label: string;
  required?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <label className="label">
      {label}
      {/* The pattern stops a required field being filled with only spaces. */}
      <input
        className="field" name={name} required={required} autoFocus={autoFocus} maxLength={80}
        pattern={required ? ".*\\S.*" : undefined} title={required ? "Please fill this in" : undefined}
      />
    </label>
  );
}

/** A missing paper. One tap marks it ready, and Undo takes it back. */
export function PaperTick({ label, detail, tick }: { label: string; detail?: string; tick: () => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1 leading-tight">
      <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={false} onChange={tick} />
      <span className="min-w-0 break-words">{label}{detail && <span className="block text-sm text-quiet">{detail}</span>}</span>
    </label>
  );
}

/** Moves the order on. It stops to ask when the goods would leave without a paper. */
export function MoveOn({ order, save }: { order: Order; save: Save }) {
  const [checking, setChecking] = useState(false);
  const stages = STAGES[order.mode];
  const next = stages[stages.indexOf(order.stage) + 1];
  if (!next) return null;

  function move(reason?: string) {
    const moved = moveTo(order, next, reason);
    setChecking(!moved);
    if (moved) save(moved, `Moved to ${next}`);
  }

  const missing = missingPapers(order);
  return (
    <>
      <button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => move()}><ArrowRight aria-hidden className="size-5" />Move to {next}</button>
      {checking && (
        <Modal title={missing.length === 1 ? "1 paper is missing" : `${missing.length} papers are missing`} onClose={() => setChecking(false)}>
          <DispatchCheck missing={missing} cancel={() => setChecking(false)} send={move} />
        </Modal>
      )}
    </>
  );
}

function DispatchCheck({ missing, cancel, send }: {
  missing: string[];
  cancel: () => void;
  send: (reason: string) => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send(String(new FormData(event.currentTarget).get("reason")));
      }}
    >
      <ul className="mb-4 list-disc pl-5">{missing.map((name) => <li key={name}>{name}</li>)}</ul>
      <TextField name="reason" label="Reason for sending without them" />
      <div className="mt-3 grid gap-2">
        <button type="button" className="btn btn-primary" onClick={cancel}>Hold the dispatch</button>
        <button className="btn btn-outline">Dispatch anyway</button>
      </div>
    </form>
  );
}

/** Yellow ticks for what is done, joined by a line to what comes next. */
export function StageList({ mode, stage }: { mode: Mode; stage: string }) {
  const stages = STAGES[mode];
  const now = stages.indexOf(stage);
  return (
    <ol>
      {stages.map((name, i) => (
        <li key={name} aria-current={i === now ? "step" : undefined} className="relative flex min-h-16 gap-3.5 last:min-h-0">
          {i < stages.length - 1 && <span aria-hidden className={`absolute top-7 bottom-0 left-[13px] w-0.5 ${i < now ? "bg-brand" : "bg-line"}`} />}
          <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${i <= now ? "border-brand bg-brand text-on-brand" : "border-edge"}`}>{i <= now && <Check className="size-4" strokeWidth={3} />}</span>
          <span className={`text-lg leading-7 ${i === now ? "font-bold" : i > now ? "text-quiet" : ""}`}>{name}{i < now && <span className="sr-only"> (done)</span>}{i === now && <span className="block text-sm leading-tight font-normal text-brand">Now</span>}</span>
        </li>
      ))}
    </ol>
  );
}
