import type { ReactNode } from "react";
import { formatTime } from "@/shared/format";
import { SLOTS } from "./config";
import type { slotState, Status, Visit } from "./logic";

type State = ReturnType<typeof slotState>;

const FILL: Record<State["label"], string> = {
  Free: "border-edge bg-surface text-ink",
  Past: "border-transparent bg-ink/5 text-quiet",
  Booked: "border-[#8fd3c5] bg-[#d3f1ea] text-ink",
  Arrived: "border-[#e5b94a] bg-[#ffecb8] text-ink",
  "With dentist": "border-brand bg-brand text-white",
  Completed: "border-line bg-ink/5 text-quiet",
  "No-show": "border-[#e6a3b4] bg-[#fde8ed] text-[#8f1536]",
};

/** The day's slots: who has each one, and which are free to book. */
export function DaySheet({ state, onPick }: { state: (time: string) => State; onPick: (time: string, visit?: Visit) => void }) {
  return (
    <div className="grid gap-5">
      {Object.entries(SLOTS).map(([part, times]) => (
        <section key={part} aria-label={part}>
          <h2 className="font-bold">{part}</h2>
          <div className="mt-1.5 grid grid-cols-3 gap-2 max-[22rem]:grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
            {times.map((time) => {
              const { visit, label } = state(time);
              return (
                <button
                  key={time} type="button" disabled={label === "Past"} onClick={() => onPick(time, visit)}
                  className={`min-h-16 min-w-0 rounded-(--control-radius) border px-2 py-1.5 text-left leading-tight enabled:hover:border-ink ${FILL[label]}`}
                >
                  <span className="block font-extrabold whitespace-nowrap">{formatTime(time)}</span>
                  <span className="block truncate text-sm font-semibold">{visit?.name ?? label}</span>
                  {visit && <span className="block truncate text-sm">{label}</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

const CHIPS: Record<Status, [string, string]> = {
  Booked: ["text-quiet", "Expected"], Arrived: ["text-good", "Checked in"], "With dentist": ["text-warn", "With the dentist"], Completed: ["text-quiet", "Done"], "No-show": ["text-late", "Didn't come"],
};
export const StatusChip = ({ status }: { status: Status }) => <span className={`chip ${CHIPS[status][0]}`}>{CHIPS[status][1]}</span>;

const INSIDE: Record<string, ReactNode> = {
  "Root Canal Consult": <path d="M17 18c3-4 11-4 14 0 1 4-2 6-4 8v10M21 36V26c-3-2-5-4-4-8" fill="#1fa58a" fillOpacity=".55" />,
  "Teeth Cleaning": <path d="M34 8l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5zM20 22l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill="#1fa58a" stroke="none" />,
  "Tooth Pain Check": <path d="M26 12l-7 10h6l-3 9 9-12h-6l3-7z" fill="#1fa58a" stroke="none" />,
  "Braces Follow-up": <path d="M6 20h36M15 16h7v8h-7zM27 16h7v8h-7z" fill="#bfe9df" />,
};

/** A tooth, with a sign of what is being done to it. */
export function Tooth({ service, className }: { service: string; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className={className}>
      <path d="M24 8c-4 0-5-2-9-2C9 6 7 11 7 17c0 7 4 9 5 15 1 5 1 11 4 11 4 0 3-12 8-12s4 12 8 12c3 0 3-6 4-11 1-6 5-8 5-15 0-6-2-11-8-11-4 0-5 2-9 2z" fill="#fff" />
      {INSIDE[service]}
    </svg>
  );
}
