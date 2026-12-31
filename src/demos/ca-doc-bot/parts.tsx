import type { Status } from "./logic";

const INK: Record<Status, string> = { Pending: "text-[#8a4b00]", Overdue: "text-[#b3121d]", Received: "text-[#1c4fa0]", Filed: "text-[#0b6b3a]" };

/** The key makes a changed status stamp itself onto the page again. */
export function Stamp({ status }: { status: Status }) {
  return <span key={status} className={`stamp ${status === "Filed" ? "stamp-down" : ""} ${INK[status]}`}>{status}</span>;
}
