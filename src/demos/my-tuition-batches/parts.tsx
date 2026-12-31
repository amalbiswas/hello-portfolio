import { CalendarX2, IndianRupee, TrendingDown } from "lucide-react";
import type { Reason } from "./logic";
import { formatDate } from "@/shared/format";

const ICONS = { Attendance: CalendarX2, Marks: TrendingDown, Fee: IndianRupee };

export function Reasons({ list }: { list: Reason[] }) {
  return (
    <ul className="mt-1 grid gap-1">
      {list.map(({ kind, text }) => {
        const Icon = ICONS[kind];
        return <li key={kind} className="flex items-start gap-2"><Icon aria-hidden className="mt-1 size-4 shrink-0 text-accent" />{text}</li>;
      })}
    </ul>
  );
}

/** The latest classes as a row of the register: filled when present, crossed when absent. */
export function Register({ classes }: { classes: { date: string; here: boolean }[] }) {
  if (!classes.length) return <p className="mt-2 text-quiet">No classes marked yet.</p>;
  return (
    <ol className="mt-2 flex flex-wrap gap-1.5">
      {classes.map(({ date, here }) => (
        <li key={date} title={formatDate(date)} className={`grid w-12 justify-items-center rounded-sm border py-1 text-xs ${here ? "border-line bg-emerald-50 text-emerald-900" : "border-red-300 bg-red-50 font-bold text-red-900"}`}>
          <span aria-hidden className="text-base leading-tight font-bold">{here ? "✓" : "✕"}</span><span className="sr-only">{here ? "Present" : "Absent"} on </span>{formatDate(date).slice(0, 5)}
        </li>
      ))}
    </ol>
  );
}

export function Results({ results }: { results: { test: { id: number; name: string; max: number }; score: number; percent: number; average: number }[] }) {
  if (!results.length) return <p className="mt-2 text-quiet">No test marks yet.</p>;
  return (
    <ul className="mt-2 grid gap-3">
      {results.map(({ test, score, percent, average }) => (
        <li key={test.id}>
          <p className="flex justify-between gap-3"><span className="min-w-0 break-words">{test.name}</span><strong className="shrink-0 font-semibold">{score} / {test.max}</strong></p>
          <span aria-hidden className="relative mt-1 block h-3 rounded-xs bg-ink/10"><span className="block h-full rounded-xs bg-brand" style={{ width: `${percent}%` }} /><span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${average}%` }} /></span>
          <p className="mt-1 text-sm text-quiet">{percent}%, batch average {average}%</p>
        </li>
      ))}
    </ul>
  );
}
