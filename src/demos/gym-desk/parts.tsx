/** One block for each place: filled blocks are booked. */
export function Capacity({ taken, places }: { taken: number; places: number }) {
  return (
    <span aria-hidden className="flex h-2.5 w-full gap-[3px]">
      {Array.from({ length: Math.max(taken, places) }, (_, i) => <span key={i} className={`min-w-0 flex-1 rounded-[2px] ${i < taken ? "bg-brand" : "bg-line"}`} />)}
    </span>
  );
}
