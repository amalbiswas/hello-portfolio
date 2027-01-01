import { CORNERS } from "./config";
import { bill, STAGES, type Damage, type Stage } from "./logic";
import { inr } from "@/shared/format";

/** One colour for each kind of damage, used on the drawing and in every list. */
export const HUES: Record<Damage, string> = { None: "", Scratch: "#f59a3c", Dent: "#ef5a4f", Crack: "#e879b9" };
const PANELS = ["M110 62c2-26 14-40 40-42v34l-28 12z", "M190 62c-2-26-14-40-40-42v34l28 12z", "M110 212c2 24 14 36 40 38v-30l-28-12z", "M190 212c-2 24-14 36-40 38v-30l28-12z"];

/** A line drawing of the car from above, front at the top, with each damaged corner filled in. */
export function CarMap({ damage, sides = false, className }: { damage: Damage[]; sides?: boolean; className: string }) {
  const found = damage.map((d, i) => (d === "None" ? "" : `${CORNERS[i]}: ${d.toLowerCase()}`)).filter(Boolean).join(", ");
  const side = <><path d="M8 46c0-10 8-14 24-17L60 12c10-5 62-5 78 2l26 15c18 2 26 7 26 17v8H8z" /><path d="M46 29l18-13h34v13zM104 16h28l20 13h-48zM100 29v25" /><circle cx="42" cy="54" r="14" /><circle cx="156" cy="54" r="14" /><circle cx="42" cy="54" r="7" /><circle cx="156" cy="54" r="7" /></>;
  return (
    <svg role="img" aria-label={found || "No damage marked"} viewBox={sides ? "0 0 300 270" : "98 10 104 250"} className={className} fill="#242c34" stroke="#93a4b0" strokeWidth="1.5" strokeLinejoin="round">
      {sides && <><g transform="translate(78 35) rotate(90)">{side}</g><g transform="translate(222 235) rotate(-90)">{side}</g></>}
      <path d="M110 62c0-30 16-42 40-42s40 12 40 42v148c0 30-16 42-40 42s-40-12-40-42z" />
      <path d="M120 100c12-14 48-14 60 0l-8 24h-44zM127 186h46l7 22c-12 10-48 10-60 0zM127 130h46v50h-46zM117 106l7 22v54l-7 18zM183 106l-7 22v54l7 18zM122 66c14-8 42-8 56 0M110 104l-10 4 2 8 8-2M190 104l10 4-2 8-8-2" fill="#1a2026" />
      {damage.map((d, i) => d !== "None" && <path key={i} d={PANELS[i]} fill={HUES[d]} fillOpacity="0.75" stroke={HUES[d]} strokeWidth="2.5" />)}
    </svg>
  );
}

/** The damage in words, with the same colours as the drawing. */
export function DamageList({ damage }: { damage: Damage[] }) {
  if (damage.every((d) => d === "None")) return <p className="text-quiet">No damage marked.</p>;
  return (
    <ul className="grid gap-1.5">
      {damage.map((d, i) => d !== "None" && <li key={i} className="flex items-center gap-2"><span aria-hidden className="size-3.5 shrink-0 rounded-xs" style={{ background: HUES[d] }} />{d}, {CORNERS[i].toLowerCase()}</li>)}
    </ul>
  );
}

/** Four short bars, filled up to where the car is now. */
export function StageBar({ stage, names = false }: { stage: Stage; names?: boolean }) {
  const step = STAGES.indexOf(stage);
  return (
    <ol className="grid grid-cols-4 gap-1">
      {STAGES.slice(0, 4).map((name, i) => <li key={name} aria-current={i === step ? "step" : undefined} className={`border-t-4 text-sm leading-tight ${names ? "pt-1.5" : ""} ${i <= step ? "border-brand font-bold" : "border-edge/50 text-quiet"}`}><span className={names ? "" : "sr-only"}>{name}</span></li>)}
    </ol>
  );
}

export function Plate({ children, large = false }: { children: string; large?: boolean }) {
  return (
    <span className={`inline-flex overflow-hidden rounded-[0.2rem] border-2 border-[#15231d] bg-white font-extrabold tracking-wide whitespace-nowrap text-[#15231d] ${large ? "text-base lg:text-2xl" : "text-base"}`}>
      <span aria-hidden className="grid content-end bg-[#1746a2] px-1 pb-0.5 text-[0.5rem] leading-none text-white">IND</span>
      <span className="px-2 pt-0.5">{children}</span>
    </span>
  );
}

export function BillTotal({ items }: { items: { price: number }[] }) {
  const { subtotal, cgst, sgst, total } = bill(items);
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-3 text-sm">
      <dt className="text-quiet">Subtotal</dt><dd className="text-right">{inr(subtotal)}</dd>
      <dt className="text-quiet">CGST 9%</dt><dd className="text-right">{inr(cgst)}</dd>
      <dt className="text-quiet">SGST 9%</dt><dd className="text-right">{inr(sgst)}</dd>
      <dt className="text-lg font-extrabold">Total</dt><dd className="text-right text-lg font-extrabold">{inr(total)}</dd>
    </dl>
  );
}
