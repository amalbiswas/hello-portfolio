import { formatDate } from "@/shared/format";
import { count, daysBetween, outcome, type Bill, type State } from "./logic";

const DOT = "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full";

/** The bill's life on one line: delivery, due date, promises and today. */
export function Timeline({ bill, state, today, full = false }: { bill: Bill; state: State; today: string; full?: boolean }) {
  const promises = bill.log.filter((e) => e.kind === "promise").map((p) => ({ ...p, result: outcome(bill, p, today) }));
  const end = [today, state.due.on, ...promises.map((p) => p.by)].reduce((a, b) => (a > b ? a : b));
  const length = Math.max(1, daysBetween(bill.delivered, end));
  const at = (day: string) => `${Math.max(0, (daysBetween(bill.delivered, day) / length) * 100)}%`;
  const lateFrom = state.owed > 0 && state.late > 0 ? state.due.on : "";
  const mark = (result: string) => (result === "broken" ? "border-late bg-surface" : result === "kept" ? "border-accent bg-accent" : "border-accent bg-surface");
  return (
    <div>
      <div aria-hidden className={`relative mx-1.5 ${full ? "h-6" : "h-3"}`}>
        <span className="absolute inset-x-0 top-1/2 h-px bg-edge" />
        <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 bg-edge" style={{ width: at(state.due.on && state.due.on < today ? state.due.on : today) }} />
        {lateFrom && <span className="absolute top-1/2 h-1 -translate-y-1/2 bg-late" style={{ left: at(lateFrom), width: `calc(${at(today)} - ${at(lateFrom)})` }} />}
        <span className={`${DOT} size-2 bg-edge`} style={{ left: 0 }} />
        {state.due.on && <span className="absolute top-1/2 h-full w-0.5 -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: at(state.due.on) }} />}
        {promises.map((p) => <span key={p.id} className={`${DOT} size-3 border-2 ${mark(p.result)}`} style={{ left: at(p.by) }} />)}
        {full && <span className={`${DOT} size-2.5 bg-ink`} style={{ left: at(today) }} />}
      </div>
      {full && (
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li><span aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-edge" />Delivered {formatDate(bill.delivered)}</li>
          {state.due.on && <li><span aria-hidden className="mr-1.5 inline-block h-3 w-0.5 bg-ink align-[-1px]" />{state.due.on < today ? "Was due" : "Due"} {formatDate(state.due.on)}</li>}
          {promises.map((p) => <li key={p.id}><span aria-hidden className={`mr-1.5 inline-block size-3 rounded-full border-2 align-[-1px] ${mark(p.result)}`} />Promised {formatDate(p.by)}, {p.result === "waiting" ? "not due yet" : p.result}</li>)}
          <li><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full bg-ink" />Today</li>
        </ul>
      )}
    </div>
  );
}

export function Habits({ kept, broken, usual }: { kept: number; broken: number; usual: number | null }) {
  const promises = kept + broken === 0 ? "No promises yet" : `Kept ${kept} of ${count(kept + broken, "promise")}`;
  return <>{promises}. {usual === null ? "No bill paid in full yet." : usual === 0 ? "Usually pays on time." : `Usually pays ${count(usual, "day")} late.`}</>;
}
