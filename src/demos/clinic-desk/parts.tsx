import { formatTime } from "@/shared/format";
import { SLOTS } from "./config";
import type { slotState, Visit } from "./logic";

type State = ReturnType<typeof slotState>;

const FILL: Record<State["label"], string> = {
  Free: "border-edge bg-surface text-ink",
  Past: "border-transparent bg-ink/5 text-quiet",
  Booked: "border-[#9ed3d1] bg-[#d9f1ef] text-ink",
  Arrived: "border-[#e5b94a] bg-[#ffecb8] text-ink",
  "With dentist": "border-brand bg-brand text-white",
  Completed: "border-line bg-ink/5 text-quiet",
  "No-show": "border-[#e6a3b4] bg-[#fde8ed] text-[#8f1536]",
};

/** The day's slots: who has each one, and which are free to book. */
export function DaySheet({ state, onPick }: { state: (time: string) => State; onPick: (time: string, visit?: Visit) => void }) {
  return (
    <div className="grid gap-4">
      {Object.entries(SLOTS).map(([part, times]) => (
        <section key={part} aria-label={part}>
          <h2 className="font-bold">{part}</h2>
          <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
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
