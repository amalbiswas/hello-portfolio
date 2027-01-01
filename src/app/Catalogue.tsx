"use client";

import { Building2, Calculator, CarFront, CircleHelp, Dumbbell, Factory, GraduationCap, House, LayoutGrid, Scissors, Search, Stethoscope, Store, Truck, UtensilsCrossed, Wrench, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { demos, INDUSTRIES, type Industry } from "@/demos/registry";
import { AppIcon } from "./AppIcon";
import { AppTile, PHONE, TILE, TILES } from "./AppTile";
import { AskButton } from "./AskButton";
import { findApps, suggest, type Suggestion } from "./search";
import { WIDE } from "./Site";

const ICONS: Record<Industry, LucideIcon> = {
  "Clinics and dentists": Stethoscope, "Gyms and fitness": Dumbbell, "Restaurants and cafes": UtensilsCrossed, "CA and taxation": Calculator, "Salons and beauty": Scissors,
  "Home services": Wrench, "Coaching and tuition": GraduationCap, "Real estate": House, "Housing societies": Building2, Manufacturing: Factory,
  "Wholesale and trading": Store, Garages: CarFront, Transport: Truck,
};

export function Catalogue() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState<Industry | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wanted = query.trim();
  const shown = industry ? demos.filter((d) => d.industries.includes(industry)) : findApps(wanted);
  const options = suggest(query);
  const listed = open && options.length > 0;

  const close = () => { setOpen(false); setActive(-1); };
  const showApps = () => { close(); document.getElementById("apps")?.scrollIntoView(); };
  function choose(s: Suggestion) {
    if (s.kind === "App") return router.push(`/apps/${s.slug}`);
    setIndustry(s.kind === "Industry" ? s.industry : null);
    setQuery(s.kind === "Industry" ? "" : s.text);
    showApps();
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const by = event.key === "ArrowDown" ? 1 : -1;
      setActive(!listed ? 0 : (active + by + options.length + (active < 0 && by < 0 ? 1 : 0)) % options.length);
      setOpen(true);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (listed && options[active]) choose(options[active]); else showApps();
    } else if (event.key === "Escape" && listed) {
      // The first press closes the list and keeps the words.
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <section className="bg-[#e3edf3]">
        <div className={`${WIDE} lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]`}>
        <div className="pt-7 pb-6 lg:self-center lg:py-14">
          <h1 className="max-w-3xl text-3xl leading-[1.12] font-bold tracking-tight text-balance sm:text-4xl xl:text-5xl">Find an app for your business or community, and try it now.</h1>
          <p className="mt-3 text-lg text-quiet">{demos.length} working demos for Indian small businesses and housing societies. No sign-up.</p>
          <div className="relative mt-5 max-w-2xl" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
            <Search aria-hidden className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-quiet" />
            {/* A search looks through every app, whichever industry was chosen. */}
            <input
              type="search" role="combobox" aria-label="Search by problem or business" aria-expanded={listed} aria-controls="suggestions" aria-autocomplete="list" autoComplete="off"
              aria-activedescendant={listed && active >= 0 ? `suggestion-${active}` : undefined}
              value={query} placeholder="What takes up your time?" onKeyDown={onKey} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
              onChange={(e) => { setQuery(e.target.value); setIndustry(null); setOpen(true); setActive(-1); }}
              className="block h-14 w-full rounded-lg border border-edge bg-white pr-4 pl-12 text-lg text-ink placeholder:text-quiet"
            />
            <ul id="suggestions" role="listbox" aria-label="Suggestions" hidden={!listed} className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-edge bg-white py-1 shadow-xl">
              {options.map((s, i) => {
                const Icon = s.kind === "Industry" ? ICONS[s.industry] : CircleHelp;
                return (
                  <li
                    key={s.text} id={`suggestion-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(s)}
                    className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 leading-tight hover:bg-[#e3edf3] aria-selected:bg-[#e3edf3]"
                  >
                    {s.kind === "App" ? <AppIcon slug={s.slug} className="-mx-1 size-7 rounded-md" /> : <Icon aria-hidden className="size-5 shrink-0 text-quiet" />}
                    <span className="min-w-0 flex-1">{s.text}</span>
                    {s.kind !== "Problem" && <span className="shrink-0 text-sm text-quiet">{s.kind}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
          {/* Three apps that look nothing alike. */}
          <div aria-hidden className="relative h-full min-h-96 overflow-hidden max-lg:hidden">
            {[["my-tuition-batches", "left-0 top-24"], ["gym-desk", "right-0 top-24"], ["bistro-beep", "left-1/2 top-9 -translate-x-1/2 shadow-2xl"]].map(([slug, place]) => (
              <div key={slug} className={`absolute w-[42%] rounded-4xl border-[6px] ${PHONE} ${place}`}><Image src={`/shots/${slug}/phone.webp`} alt="" width={780} height={1560} preload sizes="240px" className="w-full rounded-[1.6rem]" /></div>
            ))}
          </div>
        </div>
      </section>

      <section id="apps" aria-labelledby="apps-title" className={`${WIDE} pt-6 pb-12 lg:pt-9 lg:pb-16`}>
        <h2 id="apps-title" className="text-2xl font-bold tracking-tight">Choose your industry</h2>
        <div role="group" aria-labelledby="apps-title" className="-mx-4 mt-3 grid auto-cols-[6.75rem] grid-flow-col grid-rows-2 gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:grid-flow-row lg:grid-cols-7 lg:gap-3 lg:px-0">
          {[null, ...INDUSTRIES].map((name) => {
            const Icon = name ? ICONS[name] : LayoutGrid;
            return (
              <button
                key={name ?? "All"} type="button" aria-pressed={industry === name && !wanted} onClick={() => { setIndustry(name); setQuery(""); }}
                className="group flex min-h-22 flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-1.5 py-2 text-center text-sm leading-tight font-semibold hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                <Icon aria-hidden className="size-6 shrink-0 text-[#1d5f86] group-aria-pressed:text-white" />{name ?? "All industries"}
              </button>
            );
          })}
        </div>
        <p role="status" className={wanted || industry ? "mt-5 text-quiet" : "sr-only"}>{shown.length} {shown.length === 1 ? "app" : "apps"} for {wanted ? `“${wanted}”` : industry ?? "all industries"}</p>
        <ul className={`mt-4 ${TILES}`}>
          {shown.map((app) => <AppTile key={app.slug} app={app} />)}
          <li className={`flex flex-col justify-center gap-2 border border-edge bg-white p-5 md:p-7 ${TILE}`}>
            <h3 className="text-lg font-bold">{shown.length ? "Need something else?" : "We don't have that app yet."}</h3>
            <p className="text-quiet">Tell us about the job, and we can talk about building it.</p>
            <AskButton about={wanted && !shown.length ? `no app for "${wanted}"` : "the apps"} label="Ask for an app" className="btn-outline mt-2 self-start" />
          </li>
        </ul>
      </section>
    </>
  );
}
