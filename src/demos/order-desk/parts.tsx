"use client";

import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/shared/ui/kit";
import { STAGES, type Mode } from "./config";
import { formatDate, hasLeft, isLate, missingPapers, moveTo, type Order } from "./logic";

export type Save = (changed: Order, message: string) => void;

export function DueDate({ order, today }: { order: Order; today: string }) {
  return isLate(order, today) ? (
    <strong className="text-late">Late, was due {formatDate(order.due)}</strong>
  ) : (
    <span>{hasLeft(order) ? "Was due" : "Due"} {formatDate(order.due)}</span>
  );
}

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

/** Every stage on one line. Yellow marks only the stage being looked at. */
export function StageLine({ label, steps, onPick }: {
  label: string;
  steps: { name: string; label: string; mark: number | "done" | ""; on: boolean }[];
  onPick?: (name: string) => void;
}) {
  return (
    <ol aria-label={label} className="isolate -mx-1 mt-3 flex">
      {steps.map(({ name, label: short, mark, on }, i) => {
        const inside = (
          <>
            <span className={`relative z-1 grid size-8 place-items-center rounded-full border-2 border-ink font-bold ${on ? "bg-accent text-[#1d2224]" : mark === "done" ? "bg-ink text-surface" : "bg-surface"}`}>
              {mark === "done" ? <Check aria-hidden className="size-4" /> : mark}
            </span>
            <span className={`mt-1 text-sm font-stretch-75% ${on ? "font-bold" : ""}`}>{short}</span>
          </>
        );
        return (
          <li key={name} aria-current={!onPick && on ? "step" : undefined} className="relative min-w-0 flex-1">
            {i > 0 && <span aria-hidden className="absolute top-[21px] right-1/2 h-0.5 w-full bg-ink" />}
            {onPick ? (
              <button type="button" aria-pressed={on} aria-label={`${name}, ${mark}`} className="flex min-h-11 w-full flex-col items-center py-1.5" onClick={() => onPick(name)}>{inside}</button>
            ) : <span className="flex flex-col items-center py-1.5">{inside}{mark === "done" && <span className="sr-only">done</span>}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** A missing paper. One tap marks it ready, and Undo takes it back. */
export function PaperTick({ label, detail, tick }: { label: string; detail?: string; tick: () => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1 leading-tight">
      <input type="checkbox" className="size-5 shrink-0 accent-ink" checked={false} onChange={tick} />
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

export function StageList({ mode, stage }: { mode: Mode; stage: string }) {
  const stages = STAGES[mode];
  const now = stages.indexOf(stage);
  return (
    <ol>
      {stages.map((name, i) => (
        <li key={name} aria-current={i === now ? "step" : undefined} className="relative flex items-center gap-3 pb-4 last:pb-0">
          {i < stages.length - 1 && <span aria-hidden className={`absolute top-7 left-[13px] h-full w-0.5 ${i < now ? "bg-brand" : "bg-line"}`} />}
          <span
            aria-hidden
            className={`relative grid size-7 shrink-0 place-items-center rounded-full border-2 ${
              i < now ? "border-brand bg-brand text-white" : i === now ? "border-brand bg-surface" : "border-edge bg-surface"
            }`}
          >
            {i < now ? <Check className="size-4" /> : i === now && <span className="size-2.5 rounded-full bg-brand" />}
          </span>
          <span className={i === now ? "font-bold" : i > now ? "text-quiet" : ""}>
            {name}{i < now && <span className="sr-only"> (done)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
