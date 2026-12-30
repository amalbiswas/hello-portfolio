"use client";

import Link from "next/link";
import { useState } from "react";
import { demos, planned } from "@/demos/registry";
import { DemoPreview } from "./DemoPreview";

const SOON = "Coming Soon";
const FILTERS = ["All", ...new Set(demos.map((d) => d.sector)), SOON];

export function DemoGrid() {
  const [filter, setFilter] = useState("All");
  const shown = demos.filter((d) => filter === "All" || d.sector === filter);
  return (
    <>
      <div role="group" aria-label="Filter demos by business type" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 py-1">
        {FILTERS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
            className="btn shrink-0 rounded-full border-slate-300 bg-white text-slate-700 hover:border-slate-500 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((demo) => (
          <li key={demo.slug} className="card flex flex-col">
            <DemoPreview slug={demo.slug} />
            <div className="flex flex-1 flex-col p-5">
              <p><span className="pill bg-slate-100 text-slate-700">{demo.badge}</span></p>
              <h3 className="mt-3 text-xl font-extrabold tracking-tight">{demo.title}</h3>
              <p className="mt-1.5 text-quiet">{demo.pain}</p>
              <ul className="mt-4 mb-5 flex flex-wrap gap-1.5">
                {demo.chips.map((chip) => <li key={chip} className="rounded-md border border-line px-2 py-1 text-xs font-semibold text-slate-600">{chip}</li>)}
              </ul>
              <Link href={`/demos/${demo.slug}`} aria-label={`Launch live demo: ${demo.title}`} className="btn mt-auto w-full bg-ink text-white hover:bg-slate-700">
                Launch Live Demo →
              </Link>
            </div>
          </li>
        ))}
        {(filter === SOON || filter === "All") && planned.map((demo) => (
          <li key={demo.title} className="flex flex-col rounded-xl border border-dashed border-slate-300 p-5">
            <p><span className="pill bg-amber-100 text-amber-900">Coming soon</span></p>
            <h3 className="mt-3 text-lg font-bold">{demo.title}</h3>
            <p className="text-sm font-semibold text-quiet">{demo.audience}</p>
            <p className="mt-1.5 text-quiet">{demo.pain}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
