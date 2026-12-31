"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { demos, planned, type Demo } from "@/demos/registry";
import { AppTile } from "./AppTile";
import { AskButton } from "./AskButton";
import { WIDE } from "./Site";

const SECTORS = ["All apps", ...new Set(demos.map((d) => d.sector))];
const NEEDS = [...new Set(demos.flatMap((d) => d.needs))];

/** Every word typed must appear somewhere in the app's own text. */
function matches(text: string, query: string): boolean {
  return query.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));
}
const words = (d: Demo) => [d.title, d.sector, d.audience, d.pain, d.banner, d.keywords, ...d.needs, ...d.features.flatMap((f) => [f.title, f.text])].join(" ");

export function Catalogue() {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState(SECTORS[0]);
  const wanted = query.trim();
  const shown = demos.filter((d) => (sector === SECTORS[0] || d.sector === sector) && matches(words(d), wanted));
  const coming = sector === SECTORS[0] ? planned.filter((p) => matches(`${p.title} ${p.audience} ${p.pain}`, wanted)) : [];
  const search = (text: string) => { setQuery(text); setSector(SECTORS[0]); };

  return (
    <>
      <section className="bg-ink text-white">
        <div className={`${WIDE} pt-8 pb-10 lg:pt-14 lg:pb-14`}>
          <h1 className="max-w-3xl text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">Find an app for your business, and try it now.</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">
            Working apps for Indian factories, CA firms, clinics, gyms, garages and transporters. Open any demo without signing up. Customize to automate your business.
          </p>
          <label className="relative mt-7 block max-w-3xl">
            <span className="sr-only">Search apps by business or problem</span>
            <Search aria-hidden className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-quiet" />
            <input
              type="search" value={query} onChange={(e) => search(e.target.value)} placeholder="Search by business or problem"
              className="block h-14 w-full rounded-lg bg-white pr-4 pl-12 text-lg text-ink placeholder:text-quiet"
            />
          </label>
          <div role="group" aria-label="Common problems" className="mt-3 flex flex-wrap gap-x-5 text-sm">
            {NEEDS.map((need) => (
              <button key={need} type="button" aria-pressed={query === need} onClick={() => search(query === need ? "" : need)} className="min-h-11 text-slate-200 underline decoration-slate-500 underline-offset-4 hover:decoration-white aria-pressed:font-bold aria-pressed:text-white aria-pressed:decoration-saffron aria-pressed:decoration-2">
                {need}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="sticky top-0 z-30 border-b border-line bg-white">
        <div role="group" aria-label="Show apps for" className={`${WIDE} flex gap-6 overflow-x-auto`}>
          {SECTORS.map((name) => (
            <button
              key={name} type="button" aria-pressed={sector === name} onClick={() => { setSector(name); setQuery(""); }}
              className="min-h-13 shrink-0 border-b-3 border-transparent pt-0.5 text-sm font-semibold text-quiet hover:text-ink aria-pressed:border-saffron aria-pressed:text-ink"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <section id="apps" aria-labelledby="apps-title" className={`${WIDE} py-10 lg:py-14`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="apps-title" className="text-2xl font-bold tracking-tight sm:text-3xl">{sector === SECTORS[0] ? "Apps you can try" : sector}</h2>
          <p role="status" className="text-quiet">{shown.length} {shown.length === 1 ? "app" : "apps"}{wanted && ` for "${wanted}"`}</p>
        </div>
        {shown.length > 0 && <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{shown.map((app) => <AppTile key={app.slug} app={app} />)}</ul>}
        {shown.length + coming.length === 0 && (
          <div className="mt-6 rounded-lg border border-line bg-white p-6 sm:p-8">
            <p className="text-lg font-bold">We don&apos;t have that app yet.</p>
            <p className="mt-1 max-w-xl text-quiet">Tell us about the job, and we can talk about building it.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <AskButton about={wanted ? `no app for "${wanted}"` : "the apps"} label="Ask for this app" />
              <button type="button" className="btn btn-outline" onClick={() => search("")}>Show all apps</button>
            </div>
          </div>
        )}
        {coming.length > 0 && (
          <div className="mt-14">
            <h2 className="text-2xl font-bold tracking-tight">Planned next</h2>
            <p className="mt-1 text-quiet">Need one of these sooner? Your way of working can shape it.</p>
            <ul className="mt-5 divide-y divide-line rounded-lg border border-line bg-white">
              {coming.map((app) => (
                <li key={app.title} className="grid items-center gap-x-6 gap-y-2 px-5 py-4 md:grid-cols-[14rem_1fr_auto]">
                  <h3 className="font-bold">{app.title}<span className="block text-sm font-normal text-quiet">{app.audience}</span></h3>
                  <p>{app.pain}</p>
                  <AskButton about={app.title} label="Ask about it" className="btn-outline max-md:justify-self-start" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
