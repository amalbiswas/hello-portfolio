import { formatTime } from "@/shared/format";
import { SLOTS } from "./config";
import type { Status } from "./logic";

const FILL: Record<Status | "Free", string> = {
  Free: "border-line bg-surface text-quiet",
  Booked: "border-[#9ed3d1] bg-[#d9f1ef] text-ink",
  Arrived: "border-[#e5b94a] bg-[#ffecb8] text-ink",
  Completed: "border-brand bg-brand text-white",
  "No-show": "border-[#e6a3b4] bg-[#fde8ed] text-[#8f1536]",
};

/** The day's slots, coloured by what is happening in each. */
export function DaySheet({ status, value, onChange }: {
  status: (time: string) => Status | "Free";
  value?: string;
  onChange: (time: string) => void;
}) {
  return (
    <div className="grid gap-4">
      {Object.entries(SLOTS).map(([part, times]) => (
        <section key={part} aria-label={part}>
          <h2 className="text-sm font-bold text-quiet">{part}</h2>
          <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {times.map((time) => (
              <button
                key={time} type="button" aria-pressed={value === time} onClick={() => onChange(time)}
                className={`min-h-14 rounded-(--control-radius) border px-2 py-1.5 text-left leading-tight hover:border-ink aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-ink ${FILL[status(time)]}`}
              >
                <span className="block text-sm font-extrabold">{formatTime(time)}</span>
                <span className="text-xs font-semibold">{status(time)}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
