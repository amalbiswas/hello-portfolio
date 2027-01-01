"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { demos, JOBS, type Demo } from "@/demos/registry";
import { AppTile, TILE, TILES } from "./AppTile";
import { AskButton } from "./AskButton";
import { WIDE } from "./Site";

const ALL = "All";
const under = (job: string) => (job === ALL ? demos : demos.filter((d) => d.jobs.some((j) => j === job)));

/** Every word typed must appear somewhere in the app's own text. */
function matches(text: string, query: string): boolean {
  return query.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));
}
const words = (d: Demo) => [d.title, d.sector, d.audience, d.pain, d.keywords, ...d.jobs, ...d.needs, ...d.features.flatMap((f) => [f.title, f.text])].join(" ");

export function Catalogue() {
  const [query, setQuery] = useState("");
  const [job, setJob] = useState<string>(ALL);
  const wanted = query.trim();
  const shown = under(job).filter((d) => matches(words(d), wanted));

  return (
    <>
      <section className="bg-[#e3edf3]">
        <div className={`${WIDE} pt-7 pb-6 lg:pt-12 lg:pb-9`}>
          <h1 className="max-w-3xl text-3xl leading-[1.12] font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">Find an app for your business or community, and try it now.</h1>
          <p className="mt-3 text-lg text-quiet">{demos.length} working demos for Indian small businesses and housing societies. No sign-up.</p>
          <label className="relative mt-5 block max-w-2xl">
            <span className="sr-only">Search apps by business or problem</span>
            <Search aria-hidden className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-quiet" />
            {/* A search looks through every app, whichever job was chosen. */}
            <input
              type="search" value={query} onChange={(e) => { setQuery(e.target.value); setJob(ALL); }} placeholder="Your business or problem"
              className="block h-13 w-full rounded-lg border border-edge bg-white pr-4 pl-12 text-lg text-ink placeholder:text-quiet"
            />
          </label>
        </div>
      </section>

      <section id="apps" aria-label="Apps" className={`${WIDE} pt-5 pb-12 lg:pt-7 lg:pb-16`}>
        <div role="group" aria-label="Show apps that help you" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
          {[ALL, ...JOBS].map((name) => (
            <button
              key={name} type="button" aria-pressed={job === name} onClick={() => { setJob(name); setQuery(""); }}
              className="btn shrink-0 border-edge bg-white hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
            >
              {name} <span className="font-normal">{under(name).length}</span>
            </button>
          ))}
        </div>
        <p role="status" className={wanted ? "mt-4 text-quiet" : "sr-only"}>{shown.length} {shown.length === 1 ? "app" : "apps"}{wanted && ` for "${wanted}"`}</p>
        <ul className={`mt-4 ${TILES}`}>
          {shown.map((app) => <AppTile key={app.slug} app={app} />)}
          <li className={`flex flex-col justify-center gap-2 p-5 md:p-7 ${TILE}`}>
            <h3 className="text-lg font-bold">{shown.length ? "Need something else?" : "We don't have that app yet."}</h3>
            <p className="text-quiet">Tell us about the job, and we can talk about building it.</p>
            <AskButton about={wanted && !shown.length ? `no app for "${wanted}"` : "the apps"} label="Ask for an app" className="btn-outline mt-2 self-start" />
          </li>
        </ul>
      </section>
    </>
  );
}
