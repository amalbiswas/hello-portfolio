import { CORNERS } from "./config";
import { bill, type Damage } from "./logic";
import { inr } from "@/shared/format";

const MARKS: Record<Damage, string> = { None: "", Scratch: "#f59e0b", Dent: "#ea580c", Crack: "#dc2626" };
const SPOTS = [[34, 34], [86, 34], [34, 206], [86, 206]];

/** The car from above, front at the top, with a mark on each damaged corner. */
export function CarMap({ damage, className }: { damage: Damage[]; className: string }) {
  const found = damage.map((d, i) => (d === "None" ? "" : `${CORNERS[i]}: ${d.toLowerCase()}`)).filter(Boolean).join(", ");
  return (
    <svg role="img" aria-label={found || "No damage marked"} viewBox="0 0 120 240" className={className}>
      <path d="M12 52h10v36H12zM98 52h10v36H98zM12 154h10v36H12zM98 154h10v36H98z" fill="#111827" />
      <path d="M20 46c0-26 16-36 40-36s40 10 40 36v148c0 26-16 36-40 36s-40-10-40-36z" fill="#9ca3af" />
      <path d="M30 78c8-12 52-12 60 0l-7 24H37zM37 172h46l6 20c-10 9-48 9-58 0z" fill="#1f2937" />
      <path d="M37 106h46v62H37z" fill="#d1d5db" /><path d="M28 86l6 20v56l-6 18zM92 86l-6 20v56l6 18z" fill="#374151" />
      <path d="M27 26l14-9v8l-12 9zM93 26l-14-9v8l12 9z" fill="#fef3c7" /><path d="M26 212l12 9v-7l-11-9zM94 212l-12 9v-7l11-9z" fill="#dc2626" />
      {damage.map((d, i) => d !== "None" && (
        <g key={i} transform={`translate(${SPOTS[i][0]} ${SPOTS[i][1]})`}>
          <circle r="15" fill={MARKS[d]} stroke="#fff" strokeWidth="3" /><path d="M-6-6L6 6M6-6L-6 6" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

export function Plate({ children }: { children: string }) {
  return <span className="inline-block rounded border-2 border-ink bg-white px-2 py-0.5 text-sm font-extrabold tracking-wide whitespace-nowrap text-ink">{children}</span>;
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
