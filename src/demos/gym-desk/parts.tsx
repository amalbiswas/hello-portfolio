const PLATES = ["#d4343c", "#2f6fd0", "#ffcf1f", "#2f9e58", "#f4f4f2"];

/** A loaded bar: each plate is a booked place, each outline is a free one. */
export function Barbell({ taken, places }: { taken: number; places: number }) {
  return (
    <span aria-hidden className="relative flex h-12 w-full items-center gap-[2px] pl-4">
      <span className="absolute inset-x-0 h-1.5 rounded-full bg-[#a9adb5]" />
      <span className="relative h-6 w-1.5 shrink-0 rounded-sm bg-[#d9dbde]" />
      {Array.from({ length: Math.max(taken, places) }, (_, i) => (
        <span
          key={i} style={i < taken ? { background: PLATES[i % PLATES.length], animationDelay: `${i * 45}ms` } : undefined}
          className={`relative h-11 max-w-3 min-w-0 flex-1 rounded-[3px] ${i < taken ? "disc" : "border border-dashed border-[#8b8e95] bg-[#17181b]"}`}
        />
      ))}
    </span>
  );
}
