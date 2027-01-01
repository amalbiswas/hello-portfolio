import type { ReactNode } from "react";

/** Small drawings in the app's own colours: b is its main colour, s a light tint, y a warm spot, w white. */
const c = { b: "fill-(--brand-primary)", s: "fill-[color-mix(in_srgb,var(--brand-primary)_18%,white)]", y: "fill-[#f4b942]", w: "fill-white", n: "fill-none" };
const person = (x: number, y: number, body: string) => <><path className={body} d={`M${x - 11} ${y + 27}v-5a11 11 0 0 1 22 0v5z`} /><circle className={c.w} cx={x} cy={y} r="8" /></>;

const DRAWINGS = {
  hall: <><path className={c.s} d="M10 62V28L48 8l38 20v34z" /><path className={c.b} d="M6 30 48 8l42 22-4 5-38-20-38 20z" /><path className={c.w} d="M38 62V42a10 10 0 0 1 20 0v20z" /><path className={c.y} d="M18 40h10v10H18zM68 40h10v10H68z" /><path d="M48 32v30M4 62h88" /></>,
  court: <><circle className={c.s} cx="34" cy="26" r="18" /><path className={c.n} d="M28 9v34M40 9v34M17 20h34M17 32h34M44 41l16 23" /><path className={c.w} d="m68 30 14-10 8 10-13 11z" /><path className={c.n} d="m73 27 8 10M77 24l8 9" /><circle className={c.b} cx="70" cy="38" r="6" /></>,
  table: <><path className={c.b} d="M16 28h64l10 16H6z" /><path className={c.n} d="M14 44v20M82 44v20M28 44v12M68 44v12" /><path className={c.w} d="M45 20h6v24h-6z" /><circle className={c.y} cx="70" cy="14" r="5" /></>,
  terrace: <><path className={c.n} d="M8 14q40 20 80 0" /><path className={c.y} d="M22 20h8l-4 9zM44 24h8l-4 9zM66 20h8l-4 9z" /><path className={c.s} d="M6 48h84v8H6z" /><path className={c.n} d="M12 56v8M28 56v8M48 56v8M68 56v8M84 56v8M8 14v34M88 14v34" /><path className={c.b} d="M36 48l4-9h16l4 9z" /></>,
  sofa: <><path className={c.s} d="M20 40V24a8 8 0 0 1 8-8h40a8 8 0 0 1 8 8v16z" /><path className={c.b} d="M10 36a7 7 0 0 1 14 0v8h48v-8a7 7 0 0 1 14 0v22H10z" /><path className={c.n} d="M18 58v6M78 58v6M48 16v28" /></>,
  building: <><path className={c.s} d="M14 64V26h28v38z" /><path className={c.b} d="M42 64V8h36v56z" /><path className={c.y} d="M50 16h8v8h-8zM63 30h8v8h-8z" /><path className={c.w} d="M63 16h8v8h-8zM50 30h8v8h-8zM21 34h6v6h-6zM30 34h6v6h-6zM21 46h6v6h-6zM55 64V48h10v16z" /><path d="M6 64h84" /></>,
  calendar: <><rect className={c.w} x="18" y="12" width="60" height="52" rx="6" /><path className={c.b} d="M18 28V18a6 6 0 0 1 6-6h48a6 6 0 0 1 6 6v10z" /><path className={c.n} d="M34 6v12M62 6v12" /><path className={c.s} d="M28 36h10v8H28zM43 36h10v8H43zM28 49h10v8H28z" /><path className={c.y} d="M43 49h10v8H43zM58 36h10v8H58z" /></>,
  tools: <><path className={c.n} d="M36 24v-8a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v8" /><rect className={c.b} x="12" y="24" width="72" height="40" rx="6" /><path className={c.s} d="M12 40h72v6H12z" /><path className={c.y} d="M42 36h12v14H42z" /></>,
  family: <>{person(24, 24, c.s)}{person(72, 24, c.s)}{person(48, 34, c.b)}</>,
  inbox: <><path className={c.w} d="M26 8h44v34H26z" /><path className={c.n} d="M34 18h28M34 26h18" /><path className={c.s} d="M12 36h20l5 10h22l5-10h20v28H12z" /><circle className={c.b} cx="72" cy="20" r="13" /><path className="fill-none stroke-white" d="m66 20 4 5 8-9" /></>,
  keys: <><circle className={c.b} cx="28" cy="30" r="17" /><circle className={c.w} cx="28" cy="30" r="6" /><path className={c.y} d="M44 26h42v9h-6v9h-9v-9h-8v7h-8v-7H44z" /></>,
  phone: <><rect className={c.b} x="30" y="4" width="36" height="62" rx="6" /><path className={c.w} d="M35 12h26v44H35z" /><path className={c.s} d="M39 17h8v8h-8zM50 17h8v8h-8zM39 29h8v8h-8z" /><path className={c.y} d="M50 29h8v8h-8z" /><path d="M40 46h17" /></>,
  tooth: <><path className={c.w} d="M48 16c-8-9-26-8-26 10 0 12 6 16 8 26 2 9 4 13 8 13 5 0 4-17 10-17s5 17 10 17c4 0 6-4 8-13 2-10 8-14 8-26 0-18-18-19-26-10z" /><path className={c.n} d="M40 21q8 6 16 0" /><path className={c.y} d="m80 6 2.5 6.5 6.5 2.5-6.5 2.5L80 24l-2.5-6.5L71 15l6.5-2.5z" /></>,
  queue: <><rect className={c.w} x="20" y="10" width="56" height="56" rx="6" /><path className={c.b} d="M38 5h20v11H38z" /><circle className={c.b} cx="32" cy="29" r="4" /><circle className={c.y} cx="32" cy="42" r="4" /><circle className={c.s} cx="32" cy="55" r="4" /><path d="M42 29h24M42 42h18M42 55h22" /></>,
  bell: <><path className={c.b} d="M26 50c6-6 4-14 6-24a16 16 0 0 1 32 0c2 10 0 18 6 24z" /><path className={c.y} d="M40 50a8 8 0 0 0 16 0z" /><path className={c.n} d="M48 10V5M18 24q2-10 9-15M78 24q-2-10-9-15" /></>,
} satisfies Record<string, ReactNode>;
export type Drawing = keyof typeof DRAWINGS;

export const Art = ({ name, className = "" }: { name: Drawing; className?: string }) => (
  <svg aria-hidden viewBox="0 0 96 70" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`stroke-ink ${className}`}>{DRAWINGS[name]}</svg>
);
