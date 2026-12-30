/** Solid sheets are ready, dashed sheets are missing. */
export function PaperStack({ ready, missing }: { ready: number; missing: number }) {
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: ready + missing }, (_, i) => (
        <span
          key={i}
          className={`h-7 w-5 rounded-[2px] border ${
            i < ready ? "border-brand bg-brand/20" : "border-dashed border-late bg-white"
          }`}
        />
      ))}
    </span>
  );
}
