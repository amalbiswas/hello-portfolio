/** Small drawings of each demo's real layout, for the cards on the home page. */
const line = "block h-1.5 rounded-full";

function Quote() {
  return (
    <div className="flex h-full gap-3 bg-slate-800 p-4">
      <div className="flex-1 space-y-2 rounded-lg bg-slate-700 p-3">
        {["w-3/4", "w-full", "w-2/3"].map((w) => <span key={w} className={`${line} ${w} bg-slate-500`} />)}
        <span className="mt-3 block rounded bg-blue-600 py-1.5 text-center text-[10px] font-bold text-white">Add item</span>
      </div>
      <div className="w-[42%] rounded-sm bg-white p-3 shadow-lg">
        <span className={`${line} w-1/2 bg-slate-800`} />
        <span className={`${line} mt-3 w-full bg-slate-200`} />
        <span className={`${line} mt-1.5 w-full bg-slate-200`} />
        <span className="mt-4 block border-t border-slate-300 pt-1.5 text-right text-xs font-extrabold text-slate-900">₹47,200</span>
      </div>
    </div>
  );
}

function Orders() {
  return (
    <div className="flex h-full flex-col justify-center gap-2 bg-blue-950 p-4">
      {[["SS 304 flanges", "bg-rose-400", 2], ["Brackets", "bg-amber-400", 3], ["Base plates", "bg-emerald-400", 5]].map(([name, tone, ready]) => (
        <div key={name} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-slate-900">
          <span className={`size-2 rounded-full ${tone}`} />
          {name}
          <span className="ml-auto flex gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-3.5 w-2.5 rounded-[2px] ${n <= Number(ready) ? "bg-blue-600" : "border border-dashed border-rose-500"}`} />)}
          </span>
        </div>
      ))}
    </div>
  );
}

function Documents() {
  return (
    <div className="h-full bg-emerald-800 p-4">
      <div className="grid grid-cols-3 gap-2">
        {[["6", "bg-amber-100 text-amber-800"], ["4", "bg-blue-100 text-blue-800"], ["9", "bg-emerald-100 text-emerald-800"]].map(([n, tone]) => (
          <span key={n} className={`rounded-lg px-2 py-1.5 text-base font-extrabold ${tone}`}>{n}</span>
        ))}
      </div>
      <div className="mt-2 space-y-2 rounded-lg bg-white p-3">
        {["bg-amber-400", "bg-blue-500", "bg-emerald-500"].map((tone) => (
          <span key={tone} className="flex items-center gap-2"><span className={`${line} flex-1 bg-slate-200`} /><span className={`h-3 w-9 rounded-full ${tone}`} /></span>
        ))}
      </div>
    </div>
  );
}

function Clinic() {
  return (
    <div className="flex h-full flex-col justify-center gap-2 bg-sky-700 p-4">
      {[["10:30 AM", "Arrived", "bg-sky-100 text-sky-800"], ["11:00 AM", "Paid", "bg-emerald-100 text-emerald-800"], ["11:30 AM", "₹500 due", "bg-amber-100 text-amber-800"]].map(([time, state, tone]) => (
        <div key={time} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-slate-900">
          {time}
          <span className={`${line} flex-1 bg-slate-200`} />
          <span className={`rounded-full px-2 py-0.5 ${tone}`}>{state}</span>
        </div>
      ))}
    </div>
  );
}

const previews: Record<string, () => React.JSX.Element> = {
  "quote-engine": Quote,
  "order-desk": Orders,
  "ca-doc-bot": Documents,
  "clinic-desk": Clinic,
};

export function DemoPreview({ slug }: { slug: string }) {
  const Preview = previews[slug];
  return <div aria-hidden className="h-44 overflow-hidden rounded-t-xl"><Preview /></div>;
}
