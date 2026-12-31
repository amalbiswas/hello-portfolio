import type { ReactNode } from "react";
import { formatTime } from "@/shared/format";
import { SLOTS } from "./config";
import type { Status } from "./logic";

export const TIMES = Object.values(SLOTS).flat();

const FILL: Record<Status | "Free", string> = {
  Free: "border-[#7fb0ae] bg-white text-[#43666a]",
  Booked: "border-[#0b6e74] bg-[#8fdcd6] text-[#0c3b40]",
  Arrived: "border-[#9a6200] bg-[#ffd166] text-[#0c3b40]",
  Completed: "border-[#084d51] bg-[#0b6e74] text-white",
  "No-show": "border-[#b42348] bg-[#ffd9e1] text-[#8f1536]",
};

// Length along the gum, depth (both % of the arch) and corner shape, from the front teeth to the back.
const SHAPES = [[9.8, 8, "38% / 45%"], [10.4, 8, "42%"], [11.4, 10, "50% 50% 45% 45%"], [12.4, 10.5, "45%"], [13.6, 11, "42%"], [14.8, 13, "34%"], [15, 13, "34%"], [13.6, 12, "38%"]] as const;

/**
 * The day's appointments as the 16 teeth of the upper jaw, first slot on the left.
 * shortcut: extra slots share the same arch, so past about 20 a day the teeth start to touch.
 */
export function Arch({ status, value, onChange, children }: {
  status: (index: number, time: string) => Status | "Free";
  value?: string;
  /** Left out for a picture that can't be clicked. */
  onChange?: (time: string) => void;
  children?: ReactNode;
}) {
  return (
    <div role={onChange && "group"} aria-label={onChange && "Appointments by time"} className="relative mx-auto aspect-[1/0.96] w-full">
      {TIMES.map((time, i) => {
        const angle = Math.PI * (1.07 - (1.14 * i) / (TIMES.length - 1));
        const [width, height, borderRadius] = SHAPES[Math.min(SHAPES.length - 1, Math.floor(Math.abs(i - (TIMES.length - 1) / 2)))];
        const style = {
          left: `${(50 + 43.5 * Math.cos(angle)).toFixed(2)}%`, top: `${(80 - 73 * Math.sin(angle)).toFixed(2)}%`,
          width: `${width}%`, height: `${height}%`, borderRadius, rotate: `${(90 - (angle * 180) / Math.PI).toFixed(1)}deg`,
        };
        const now = status(i, time);
        return onChange
          ? <button key={time} type="button" aria-pressed={value === time} aria-label={`${formatTime(time)}, ${now}`} title={formatTime(time)} onClick={() => onChange(time)} className={`tooth ${FILL[now]}`} style={style} />
          : <span key={time} className={`tooth ${FILL[now]}`} style={style} />;
      })}
      {children && <div className="absolute inset-x-[21%] top-[31%] bottom-[3%] grid content-center justify-items-center text-center">{children}</div>}
    </div>
  );
}

export function ArchKey() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
      {Object.entries(FILL).map(([name, tone]) => <li key={name} className="flex items-center gap-1.5"><span aria-hidden className={`size-4 rounded-md border-2 ${tone}`} />{name}</li>)}
    </ul>
  );
}
