/** The three steps, drawn: trying the demo, painting your own signboard, using it at the counter. */
const frame = "block w-full rounded-lg";

export function TryArt() {
  return (
    <svg aria-hidden viewBox="0 0 320 220" className={frame}>
      <rect width="320" height="220" fill="#fed7aa" />
      <rect x="112" y="24" width="112" height="220" rx="14" fill="#1c1917" /><rect x="120" y="36" width="96" height="200" rx="5" fill="#fff" />
      <path d="M120 36h96v26h-96z" fill="#2563eb" />
      <path d="M130 74h50v7h-50zM130 90h76v5h-76zM130 101h60v5h-60z" fill="#94a3b8" />
      <rect x="130" y="122" width="76" height="26" rx="4" fill="#f97316" />
      <path d="M176 142c-3-9 9-12 12-4l7 19 20-3c14-1 22 7 24 18l6 48h-52l-22-38c-5-10 6-15 12-8l5 6z" fill="#b97a56" />
      <path d="M192 206l58-6 6 20h-62z" fill="#0f766e" />
    </svg>
  );
}

export function PaintArt() {
  return (
    <svg aria-hidden viewBox="0 0 320 220" className={frame}>
      <rect width="320" height="220" fill="#a7f3d0" />
      <path d="M0 190h320v30H0z" fill="#065f46" />
      <rect x="30" y="34" width="260" height="78" rx="4" fill="#065f46" /><rect x="38" y="42" width="244" height="62" fill="#fff" />
      <text x="52" y="84" fontSize="32" fontWeight="800" fill="#c2410c">Your Na</text>
      <path d="M206 112l-18 90M262 112l18 90M202 134h64M197 158h74M192 182h84" stroke="#92522c" strokeWidth="6" strokeLinecap="round" />
      <path d="M224 158h8v24h-8zM238 158h8v24h-8z" fill="#334155" />
      <path d="M216 122c0-9 38-9 38 0l2 40h-42z" fill="#1d4ed8" />
      <circle cx="235" cy="100" r="13" fill="#8d5a3a" /><path d="M222 98c0-18 26-18 26 0-8-5-18-5-26 0z" fill="#1c1917" />
      <path d="M219 126l-16-32" stroke="#8d5a3a" strokeWidth="9" strokeLinecap="round" />
      <path d="M205 98l-10-20" stroke="#92522c" strokeWidth="4" /><path d="M190 80l10-5-6-11-8 5z" fill="#c2410c" />
      <path d="M92 168h32l-4 26H96z" fill="#94a3b8" /><path d="M92 168h32v6H92z" fill="#c2410c" />
    </svg>
  );
}

export function CounterArt() {
  return (
    <svg aria-hidden viewBox="0 0 320 220" className={frame}>
      <rect width="320" height="220" fill="#bfdbfe" />
      <path d="M24 40h118v7H24zM24 88h118v7H24z" fill="#92522c" />
      <path d="M32 16h16v24H32zM78 12h14v28H78zM40 62h22v26H40zM104 60h16v28h-16z" fill="#c2410c" />
      <path d="M54 22h18v18H54zM98 18h24v22H98zM70 56h26v32H70z" fill="#0f766e" />
      <path d="M176 104c0-18 76-18 76 0l6 60h-88z" fill="#be185d" />
      <circle cx="214" cy="66" r="24" fill="#b97a56" /><path d="M188 76c-8-46 60-46 52 0-4-14-10-20-26-22-14 4-20 10-26 22z" fill="#1c1917" />
      <path d="M182 112l-34 36M248 112l-18 40-54 0" stroke="#be185d" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="106" y="106" width="42" height="62" rx="6" fill="#1c1917" /><rect x="111" y="112" width="32" height="50" fill="#fff" />
      <path d="M118 137l7 8 12-15" stroke="#047857" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 162h320v58H0z" fill="#7c2d12" /><path d="M0 162h320v10H0z" fill="#9a3412" />
    </svg>
  );
}
