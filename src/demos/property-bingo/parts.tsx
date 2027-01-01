import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import type { Answer, Cell, Place } from "./logic";
import { isSamplePicture, SAMPLE_LABEL } from "./store";

const WALLS = [["#d9e6c3", "#5b7a2b"], ["#f4d9c6", "#b4532a"], ["#cfe0ea", "#33657f"], ["#ece0b8", "#86691a"], ["#e3d6e8", "#6f4a80"]];

/** A simple picture for a place without a photo. */
export function drawing({ id, kind }: Pick<Place, "id" | "kind">): string {
  const [sky, wall] = WALLS[id % WALLS.length];
  const box = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const windows = (x: number, y: number, across: number, down: number, dx: number, dy: number) =>
    Array.from({ length: across * down }, (_, i) => box(x + (i % across) * dx, y + Math.floor(i / across) * dy, 34, 30, (i + id) % 4 ? "#fff" : "#ffe08a")).join("");
  const art = {
    Flat: box(170, 50, 190, 310, wall) + windows(192, 72, 3, 5, 56, 50) + box(247, 316, 36, 44, "#1c2412") + box(380, 140, 120, 220, wall) + windows(398, 162, 2, 4, 52, 48),
    House: `<path d="M150 210 300 100 450 210z" fill="#1c2412"/>` + box(180, 210, 240, 150, wall) + windows(206, 236, 1, 1, 0, 0) + windows(360, 236, 1, 1, 0, 0) + box(276, 270, 48, 90, "#1c2412"),
    Office: box(140, 90, 320, 270, wall) + windows(164, 114, 6, 4, 48, 52) + box(270, 322, 60, 38, "#1c2412"),
    Shop: box(150, 150, 300, 210, wall) + box(140, 130, 320, 46, "#1c2412") + box(174, 210, 150, 110, "#fff") + box(350, 210, 70, 150, "#ffe08a"),
    Plot: `<path d="M90 350 200 210h230l80 140z" fill="${wall}"/><path d="M200 210v-50M430 210v-50M200 172h230" stroke="#1c2412" stroke-width="8" fill="none"/>`,
  }[kind];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">${box(0, 0, 600, 400, sky)}<circle cx="${90 + (id % 3) * 30}" cy="80" r="30" fill="#fff"/>${art}${box(0, 356, 600, 44, "#6b7a55")}</svg>`)}`;
}

export function Picture({ place, className }: { place: Pick<Place, "id" | "kind" | "photo" | "title">; className: string }) {
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the picture is already small */}
      <img src={place.photo || drawing(place)} alt={place.photo ? `Picture of ${place.title}` : ""} loading="lazy" className="size-full object-cover" />
      <SampleLabel photo={place.photo} />
    </span>
  );
}

export function SampleLabel({ photo }: { photo: string }) {
  return isSamplePicture(photo) && <span className="absolute bottom-2 left-2 rounded-md bg-ink/85 px-2 py-0.5 text-xs font-semibold text-white">{SAMPLE_LABEL}</span>;
}

/** A tick for each need the place meets, and a cross for each it misses. */
export function Ticks({ cells }: { cells: Cell[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {cells.map(({ label, ok }) => (
        <li key={label} className={`flex items-center gap-1 rounded-md py-1 pr-2 pl-1.5 text-sm leading-tight font-semibold ${ok ? "bg-brand/10 text-good" : "border border-late/50 text-late"}`}>
          {ok ? <Check aria-hidden className="size-4 shrink-0" strokeWidth={3} /> : <X aria-hidden className="size-4 shrink-0" strokeWidth={3} />}
          <span className="sr-only">{ok ? "Yes: " : "No: "}</span><span className="min-w-0 break-words">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** On the photo: how much of the customer's list this place meets. */
export function Fit({ ticks, of }: { ticks: number; of: number }) {
  return <strong className={`absolute top-3 right-3 flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold shadow-md ${ticks === of ? "bg-brand text-white" : "bg-white text-ink"}`}>{ticks === of && <Check aria-hidden className="size-4" strokeWidth={3} />}{ticks === of ? "Fits everything" : `Fits ${ticks} of ${of}`}</strong>;
}

export function AnswerPill({ answer }: { answer: Answer }) {
  return <span className={`chip ${answer === "Liked" ? "text-good" : "text-late"}`}>{answer === "Liked" ? "Liked it" : answer}</span>;
}

/** Buttons for choosing any number of things. */
export function Chips<T extends string | number>({ label, options, value, onChange, name = String }: { label: string; options: readonly T[]; value: T[]; onChange: (value: T[]) => void; name?: (option: T) => string }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map((o) => <button key={o} type="button" aria-pressed={value.includes(o)} onClick={() => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])} className="btn border-edge px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{name(o)}</button>)}
      </div>
    </fieldset>
  );
}

export function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="card mx-auto max-w-md p-6 text-center"><h1 className="text-2xl">{title}</h1><p className="mt-2 text-quiet">{text}</p>{children}</div>;
}
