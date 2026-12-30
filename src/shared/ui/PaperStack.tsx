/** Solid sheets are ready, dashed sheets are missing. */
export function PaperStack({ ready, missing }: { ready: number; missing: number }) {
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: ready + missing }, (_, i) => (
        <span
          key={i}
          className={`h-6 w-4 rounded-[3px] border ${
            i < ready ? "border-emerald-700 bg-emerald-600" : "border-dashed border-rose-500 bg-white"
          }`}
        />
      ))}
    </span>
  );
}
