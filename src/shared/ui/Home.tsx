import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { formatDate, timeInIndia, todayInIndia } from "../format";
import { Art, type Drawing } from "./Art";

export type Tile = { href: string; title: string; text: string; /** Something to do there now. */ badge?: string; art: Drawing };
type Now = { label: string; title: string; text: string; action: string; href: string; art: Drawing };

const greeting = () => { const now = timeInIndia(); return now < "12:00" ? "Good morning" : now < "17:00" ? "Good afternoon" : "Good evening"; };

/** An app's first page: who it is for, the one thing that matters now, and a picture button for each place. */
export function Home({ name, place, now, tiles, children }: { name?: string; place?: string; now: Now; tiles: Tile[]; /** What comes next. */ children: ReactNode }) {
  const today = todayInIndia();
  const weekday = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-0 -top-4 -mx-4 h-48 bg-brand lg:-top-7 lg:-mx-8 lg:h-56" />
      <div className="relative mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 text-on-brand">
          <h1 className="text-2xl leading-tight lg:text-4xl">{greeting()}{name && `, ${name}`}</h1>
          <p>{place ?? `${weekday}, ${formatDate(today)}`}</p>
        </div>

        <div className="mt-4 grid gap-x-8 gap-y-6 lg:mt-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="min-w-0">
            <a href={now.href} className="group flex items-center gap-3 rounded-(--radius) bg-surface p-4 shadow-lg shadow-ink/15 lg:p-7">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-quiet">{now.label}</span>
                <span className="display block text-2xl leading-tight break-words lg:text-3xl">{now.title}</span>
                <span className="mt-1 block text-pretty">{now.text}</span>
                <span className="btn btn-primary mt-4">{now.action}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" /></span>
              </span>
              <Art name={now.art} className="w-26 shrink-0 self-center sm:w-40 lg:w-52" />
            </a>

            <nav aria-label="Go to" className="mt-4 grid grid-cols-2 gap-3 lg:gap-4">
              {tiles.map((t) => (
                <a key={t.href} href={t.href} className="card relative flex flex-col p-3 hover:border-ink sm:p-4 lg:flex-row lg:items-center lg:gap-5 lg:p-5">
                  <span className="rounded-[calc(var(--radius)-4px)] bg-[color-mix(in_srgb,var(--brand-primary)_7%,white)] py-3 lg:w-32 lg:shrink-0"><Art name={t.art} className="mx-auto h-15 lg:h-17" /></span>
                  <span className="mt-2.5 min-w-0 leading-snug lg:mt-0"><strong className="display block text-lg leading-tight">{t.title}</strong><span className="text-quiet">{t.text}</span></span>
                  {t.badge && <span className="pill absolute top-1.5 right-1.5 bg-[#ffd76a] text-[#402c00]">{t.badge}</span>}
                </a>
              ))}
            </nav>
          </div>
          <div className="min-w-0 lg:rounded-(--radius) lg:border lg:border-line lg:bg-surface lg:p-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
