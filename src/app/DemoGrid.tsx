"use client";

import Link from "next/link";
import { useState } from "react";
import { demos, planned } from "@/demos/registry";
import { DemoPreview } from "./DemoPreview";

const FILTERS = ["All", ...new Set(demos.map((d) => d.sector))];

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
            className="btn shrink-0 border-slate-300 bg-white text-slate-700 hover:border-slate-500 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="mt-8 grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((demo) => (
          <li key={demo.slug} className="group relative">
            <DemoPreview slug={demo.slug} />
            <h3 className="mt-5 text-3xl font-extrabold tracking-tight">
              <Link href={`/demos/${demo.slug}`} className="decoration-4 underline-offset-4 group-hover:underline after:absolute after:inset-0">{demo.title}</Link>
            </h3>
            <p className="mt-2 max-w-md text-lg">{demo.pain}</p>
            <ul className="mt-3 list-disc pl-5 text-quiet">
              {demo.chips.map((chip) => <li key={chip}>{chip}</li>)}
            </ul>
          </li>
        ))}
      </ul>
      {filter === "All" && (
        <div className="mt-16 border-t-2 border-ink pt-6">
          <h3 className="text-xl font-extrabold">Coming soon</h3>
          <ul className="mt-4 grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {planned.map((demo) => (
              <li key={demo.title}><strong className="font-bold">{demo.title}</strong> for {demo.audience.toLowerCase()}<span className="block text-quiet">{demo.pain}</span></li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
