import Link from "next/link";
import type { ReactNode } from "react";
import { demos } from "@/demos/registry";

/** An evening market street. Each shop opens the demo made for it. */
const GLOW = "#fcd34d";
const DARK = "#1c1917";

function Sign({ x, y, w, text, fill, ink = "#fff" }: { x: number; y: number; w: number; text: string; fill: string; ink?: string }) {
  return (
    <>
      <rect x={x} y={y} width={w} height="38" rx="3" fill={fill} />
      <text x={x + w / 2} y={y + 26} textAnchor="middle" fontSize="20" fontWeight="800" fill={ink}>{text}</text>
    </>
  );
}

function Person({ x, y, shirt, skin = "#b97a56" }: { x: number; y: number; shirt: string; skin?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-7 46h6v26h-6zM2 46h6v26H2z" fill="#334155" />
      <path d="M-11 20c0-7 22-7 22 0l1 28h-24z" fill={shirt} />
      <circle cy="5" r="9" fill={skin} />
      <path d="M-9 4c0-13 18-13 18 0-5-4-12-4-18 0z" fill={DARK} />
    </g>
  );
}

const shops: Record<string, ReactNode> = {
  "quote-engine": (
    <>
      <path d="M182 40h20v70h-20z" fill="#64748b" />
      <path d="M0 110l60-30v30l60-30v30l60-30v30h60v190H0z" fill="#475569" />
      <Sign x={24} y={122} w={192} text="Steel Works" fill="#f97316" ink={DARK} />
      <rect x="24" y="174" width="192" height="126" fill={GLOW} />
      <path d="M24 174h192v26H24z" fill="#94a3b8" />
      <path d="M24 182h192M24 191h192" stroke="#64748b" strokeWidth="2" />
      <path d="M44 262h84v8H44zM52 270h8v30h-8zM112 270h8v30h-8z" fill="#475569" />
      <circle cx="68" cy="246" r="16" fill="#64748b" /><circle cx="68" cy="246" r="6" fill={GLOW} />
      <path d="M84 242h36v8H84z" fill="#64748b" />
      <Person x={168} y={228} shirt="#1d4ed8" />
      <path d="M158 252l-32-2" stroke="#1d4ed8" strokeWidth="8" strokeLinecap="round" />
      <path d="M124 236l-6-10M128 234v-12M133 236l7-9" stroke="#ea580c" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  "order-desk": (
    <>
      <path d="M0 96L120 52l120 44v204H0z" fill="#9a3412" />
      <path d="M0 96L120 52l120 44v12L120 64 0 108z" fill="#7c2d12" />
      <Sign x={40} y={112} w={160} text="Wholesale" fill="#fef3c7" ink="#7c2d12" />
      <rect x="22" y="164" width="196" height="136" fill={GLOW} />
      <g fill="#c08457" stroke="#92522c" strokeWidth="2">
        <path d="M30 262h40v38H30zM70 262h40v38H70zM50 224h40v38H50zM160 262h50v38h-50zM168 230h36v32h-36z" />
      </g>
      <path d="M50 224v38M70 224v10M46 262v10M90 262v10M184 262v10M186 230v9" stroke="#fde68a" strokeWidth="5" />
      <Person x={134} y={228} shirt="#0f766e" skin="#8d5a3a" />
      <path d="M127 252h26v20h-26z" fill="#c08457" stroke="#92522c" strokeWidth="2" />
    </>
  ),
  "ca-doc-bot": (
    <>
      <rect y="36" width="240" height="264" fill="#d6c29a" />
      <path d="M0 36h240v12H0zM0 162h240v8H0z" fill="#a98f5f" />
      {[22, 92, 162].map((x) => (
        <g key={x}>
          <rect x={x} y="64" width="56" height="50" fill={x === 92 ? "#334155" : GLOW} />
          <path d={`M${x + 28} 64v50M${x} 89h56`} stroke="#8a7347" strokeWidth="4" />
        </g>
      ))}
      <Sign x={22} y={120} w={196} text="CA & Tax Office" fill="#065f46" />
      <rect x="22" y="184" width="126" height="80" fill={GLOW} />
      <path d="M22 256h126v8H22z" fill="#78350f" />
      <g stroke="#a98f5f" strokeWidth="1.5">
        <path d="M34 248h36v8H34zM36 240h36v8H36zM33 232h36v8H33zM36 224h36v8H36z" fill="#fff" /><path d="M34 216h36v8H34z" fill="#fca5a5" />
      </g>
      <Person x={112} y={200} shirt="#fff" />
      <path d="M22 264h126v36H22z" fill="#a98f5f" />
      <path d="M168 184h50v116h-50z" fill="#065f46" /><path d="M176 194h34v44h-34z" fill={GLOW} /><circle cx="210" cy="250" r="3" fill={GLOW} />
    </>
  ),
  "clinic-desk": (
    <>
      <rect y="84" width="240" height="216" fill="#e0f2fe" />
      <path d="M0 84h240v10H0z" fill="#7dd3fc" />
      <circle cx="120" cy="58" r="28" fill="#fff" /><path d="M113 40h14v11h11v14h-11v11h-14V65h-11V51h11z" fill="#dc2626" />
      <Sign x={34} y={106} w={172} text="Dental Clinic" fill="#0369a1" />
      <path d="M14 156h212l12 24H2z" fill="#fff" />
      <path d="M44 156h30l-4 24H36zM104 156h30l2 24h-34zM164 156h30l12 24h-36z" fill="#38bdf8" />
      <rect x="20" y="180" width="134" height="92" fill={GLOW} />
      <Person x={52} y={204} shirt="#be185d" skin="#d6a077" /><Person x={112} y={204} shirt="#fff" />
      <path d="M20 256h134v16H20z" fill="#7dd3fc" /><path d="M20 272h134v28H20z" fill="#bae6fd" />
      <path d="M170 188h50v112h-50z" fill="#0369a1" /><path d="M178 198h34v56h-34z" fill={GLOW} />
    </>
  ),
  "gym-desk": (
    <>
      <rect y="62" width="240" height="238" fill="#292524" />
      <path d="M0 62h240v10H0z" fill="#facc15" />
      <Sign x={24} y={86} w={192} text="Fitness Club" fill="#facc15" ink={DARK} />
      <rect x="16" y="140" width="208" height="134" fill={GLOW} />
      <path d="M44 170h152" stroke="#57534e" strokeWidth="6" strokeLinecap="round" />
      <path d="M46 146h12v48H46zM182 146h12v48h-12zM36 154h10v32H36zM194 154h10v32h-10z" fill="#44403c" />
      <path d="M96 208L88 172M144 208l8-36" stroke="#b97a56" strokeWidth="11" strokeLinecap="round" />
      <path d="M96 204c0-9 48-9 48 0l-7 38h-34z" fill="#c2410c" />
      <path d="M103 240h34l8 34h-14l-11-22-11 22H95z" fill={DARK} />
      <circle cx="120" cy="184" r="12" fill="#b97a56" /><path d="M108 183c0-17 24-17 24 0-7-5-16-5-24 0z" fill={DARK} />
      <path d="M0 274h240v26H0z" fill="#44403c" />
    </>
  ),
  "garage-desk": (
    <>
      <path d="M0 88h240v212H0z" fill="#b91c1c" /><path d="M0 88h240v10H0z" fill="#7f1d1d" />
      <circle cx="44" cy="66" r="22" fill={DARK} /><circle cx="44" cy="66" r="10" fill="#d6d3d1" />
      <circle cx="84" cy="72" r="16" fill={DARK} /><circle cx="84" cy="72" r="7" fill="#d6d3d1" />
      <Sign x={34} y={108} w={172} text="Auto Garage" fill="#f59e0b" ink={DARK} />
      <rect x="16" y="160" width="208" height="140" fill={GLOW} /><path d="M16 160h208v14H16z" fill="#94a3b8" />
      <path d="M36 252h118v7H36zM52 259h8v41h-8zM130 259h8v41h-8z" fill="#475569" />
      <path d="M34 240v-14c0-7 8-9 20-10l16-18h38l18 18c18 1 28 4 28 12v12z" fill="#1d4ed8" /><path d="M66 216l10-12h12v12zM93 204h11l12 12H93z" fill="#e0f2fe" />
      <circle cx="62" cy="241" r="11" fill={DARK} /><circle cx="128" cy="241" r="11" fill={DARK} /><circle cx="62" cy="241" r="4" fill="#d6d3d1" /><circle cx="128" cy="241" r="4" fill="#d6d3d1" />
      <Person x={188} y={228} shirt="#ea580c" skin="#8d5a3a" />
      <path d="M180 254l-22-6" stroke="#ea580c" strokeWidth="8" strokeLinecap="round" /><path d="M158 249l-12-14" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
};

export function Street() {
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Shops you can step into">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-22 border-t-8 border-stone-500 bg-stone-700 max-lg:hidden" />
      <ul className="relative mx-auto flex w-max lg:w-full lg:max-w-[96rem]">
        {demos.map((demo) => (
          <li key={demo.slug} className="w-52 shrink-0 lg:w-1/6">
            <Link href={`/demos/${demo.slug}`} className="group block -outline-offset-4">
              <svg aria-hidden viewBox="0 0 240 300" className="block w-full transition-[filter] group-hover:brightness-115">{shops[demo.slug]}</svg>
              <span className="block border-t-8 border-stone-500 bg-stone-700 px-3 pt-3 pb-5 text-center">
                <strong className="block font-bold text-white underline decoration-saffron decoration-2 underline-offset-4 group-hover:decoration-4">{demo.title}</strong>
                <span className="mt-1 block text-sm text-stone-200">{demo.audience}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
