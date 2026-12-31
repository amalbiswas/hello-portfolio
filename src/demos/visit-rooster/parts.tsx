import {
  AirVent, ArrowUpDown, Brush, Bug, Camera, Cctv, Droplets, GlassWater, Hammer, Hand, PaintRoller, Scissors, SprayCan, Sprout, WashingMachine, Zap, type LucideIcon,
} from "lucide-react";
import type { Visit } from "./logic";

const ICONS: Record<string, LucideIcon> = {
  ac: AirVent, electrician: Zap, plumber: Droplets, ro: GlassWater, appliance: WashingMachine, carpenter: Hammer, cctv: Cctv, lift: ArrowUpDown,
  pest: Bug, cleaning: SprayCan, painter: PaintRoller, gardener: Sprout, makeup: Brush, hair: Scissors, henna: Hand, photo: Camera,
};

export function TradeIcon({ id, className = "size-6" }: { id: string; className?: string }) {
  const Icon = ICONS[id];
  return <Icon aria-hidden className={`shrink-0 ${className}`} />;
}

export function StatusPill({ visit, today }: { visit: Visit; today: string }) {
  if (visit.done) return <span className="pill bg-emerald-100 text-emerald-900">Done</span>;
  if (visit.date < today) return <span className="pill bg-red-100 text-red-900">Missed</span>;
  return <span className="pill bg-ink/10 text-ink">Booked</span>;
}

/** The hours a customer or worker can still choose. */
export function HourPicker({ hours, value, onChange, label }: { hours: { hour: number; text: string }[]; value: number | undefined; onChange: (hour: number) => void; label: string }) {
  if (!hours.length) return <p className="mt-2 rounded-(--control-radius) bg-ink/5 p-3 text-quiet">No free time is long enough on this day. Please choose another day.</p>;
  return (
    <div role="group" aria-label={label} className="mt-2 grid grid-cols-3 gap-2">
      {hours.map(({ hour, text }) => (
        <button key={hour} type="button" aria-pressed={value === hour} onClick={() => onChange(hour)} className="btn border-edge bg-surface px-1 hover:border-ink aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{text}</button>
      ))}
    </div>
  );
}
