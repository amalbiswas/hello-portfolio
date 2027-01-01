/** How full an hour is. The number is always written beside it. */
export function Ring({ taken, places }: { taken: number; places: number }) {
  const full = places ? Math.min(taken / places, 1) : 0;
  return (
    <svg aria-hidden viewBox="0 0 36 36" className="size-10 shrink-0 -rotate-90">
      <circle cx="18" cy="18" r="14" fill="none" strokeWidth="6" className="stroke-line" />
      {full > 0 && <circle cx="18" cy="18" r="14" fill="none" strokeWidth="6" pathLength="100" strokeDasharray={`${full * 100} 100`} className="stroke-brand" />}
    </svg>
  );
}
