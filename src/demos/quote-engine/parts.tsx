import type { ReactNode } from "react";

const DRAWINGS: [RegExp, ReactNode][] = [
  [/flange/i, (
    <>
      <circle cx="60" cy="40" r="33" pathLength="1" /><circle cx="60" cy="40" r="14" pathLength="1" /><circle cx="60" cy="40" r="17" pathLength="1" />
      {Array.from({ length: 8 }, (_, i) => {
        const angle = ((i + 0.5) * Math.PI) / 4;
        return <circle key={i} cx={(60 + 25 * Math.cos(angle)).toFixed(2)} cy={(40 + 25 * Math.sin(angle)).toFixed(2)} r="3" pathLength="1" />;
      })}
      <path className="centre" d="M20 40h80M60 2v76" pathLength="1" />
    </>
  )],
  [/shaft|rod|pin/i, (
    <>
      <path d="M8 32h20v16H8zM28 24h38v32H28zM66 29h28v22H66zM94 33h18v14H94z" pathLength="1" /><path d="M12 32v16M108 33v14M36 36h20v8H36z" pathLength="1" />
      <path className="centre" d="M2 40h116" pathLength="1" />
    </>
  )],
  [/bracket|angle|clamp/i, (
    <>
      <path d="M22 10l14-6v48l56-8v14l-14 8-56 8z" pathLength="1" /><path d="M22 10l14 0M36 52l-14 8M22 60l56-8 14-8M78 52v14" pathLength="1" />
      <ellipse cx="29" cy="28" rx="3" ry="6" pathLength="1" /><ellipse cx="56" cy="53" rx="6" ry="2.6" pathLength="1" />
    </>
  )],
  [/laser|cut|plate|sheet/i, (
    <>
      <path d="M12 10h96v60H12z" pathLength="1" /><path d="M26 58V24h20l8 10h20l8-10h12v34H72V46H46v12z" pathLength="1" />
      <circle cx="36" cy="34" r="4" pathLength="1" /><circle cx="86" cy="34" r="4" pathLength="1" /><path d="M94 24l10-10M100 14h4v4" pathLength="1" />
    </>
  )],
];

/** A line drawing chosen from the item's description. Anything unknown gets a plain block. */
export function PartDrawing({ name, className = "" }: { name: string; className?: string }) {
  const drawing = DRAWINGS.find(([pattern]) => pattern.test(name))?.[1]
    ?? <><path d="M28 28l32-16 32 16v28L60 70 28 56z" pathLength="1" /><path d="M28 28l32 14 32-14M60 42v28" pathLength="1" /></>;
  return <svg key={DRAWINGS.findIndex(([p]) => p.test(name))} aria-hidden viewBox="0 0 120 80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className={`draw ${className}`}>{drawing}</svg>;
}
