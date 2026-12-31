import { CORNERS } from "./config";
import { bill, STAGES, type Damage, type Stage } from "./logic";
import { inr } from "@/shared/format";

const DAMAGE_RED = "#c81e1e";
const PAINTS = ["#9ca3af", "#3b74c4", "#e8eaed", "#b8372f", "#5b6b78", "#d9a514"];
const SPOTS = [[34, 34], [86, 34], [34, 206], [86, 206]];

/** The car from above, front at the top, with S, D or C on each scratched, dented or cracked corner. */
export function CarMap({ damage, paint = 0, className }: { damage: Damage[]; paint?: number; className: string }) {
  const found = damage.map((d, i) => (d === "None" ? "" : `${CORNERS[i]}: ${d.toLowerCase()}`)).filter(Boolean).join(", ");
  return (
    <svg role="img" aria-label={found || "No damage marked"} viewBox="0 0 120 240" className={className}>
      <path d="M12 52h10v36H12zM98 52h10v36H98zM12 154h10v36H12zM98 154h10v36H98z" fill="#111827" />
      <path d="M20 46c0-26 16-36 40-36s40 10 40 36v148c0 26-16 36-40 36s-40-10-40-36z" fill={PAINTS[paint % PAINTS.length]} stroke="#111827" strokeWidth="1.5" />
      <path d="M30 78c8-12 52-12 60 0l-7 24H37zM37 172h46l6 20c-10 9-48 9-58 0z" fill="#1f2937" />
      <path d="M37 106h46v62H37z" fill="#fff" fillOpacity="0.28" /><path d="M28 86l6 20v56l-6 18zM92 86l-6 20v56l6 18z" fill="#374151" />
      <path d="M27 26l14-9v8l-12 9zM93 26l-14-9v8l12 9z" fill="#fef3c7" /><path d="M26 212l12 9v-7l-11-9zM94 212l-12 9v-7l11-9z" fill="#dc2626" />
      {damage.map((d, i) => d !== "None" && (
        <g key={i} transform={`translate(${SPOTS[i][0]} ${SPOTS[i][1]})`}>
          <circle r="16" fill={DAMAGE_RED} stroke="#fff" strokeWidth="3" /><text y="7" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">{d[0]}</text>
        </g>
      ))}
    </svg>
  );
}

/** The damage in words, with the same letters as the drawing. */
export function DamageList({ damage }: { damage: Damage[] }) {
  if (damage.every((d) => d === "None")) return <p className="text-quiet">No damage marked.</p>;
  return (
    <ul className="grid gap-1.5">
      {damage.map((d, i) => d !== "None" && <li key={i} className="flex items-center gap-2"><span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white" style={{ background: DAMAGE_RED }}>{d[0]}</span>{d}, {CORNERS[i].toLowerCase()}</li>)}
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
