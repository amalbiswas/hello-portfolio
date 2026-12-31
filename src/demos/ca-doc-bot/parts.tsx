import type { Status } from "./logic";

const TONES: Record<Status, string> = {
  Pending: "bg-amber-100 text-amber-900", Overdue: "bg-rose-100 text-rose-800", Received: "bg-sky-100 text-sky-900", Filed: "bg-emerald-100 text-emerald-900",
};

export function StatusPill({ status }: { status: Status }) {
  return <span className={`pill ${TONES[status]}`}>{status}</span>;
}
