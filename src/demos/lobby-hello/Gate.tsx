"use client";

import { MessageCircle, Phone, Search } from "lucide-react";
import { useState } from "react";
import { findFlats, towerName, type Complex, type Person } from "./logic";
import { Title } from "./parts";
import type { Toast } from "./store";

// A made-up number could belong to a real person, so the buttons only say what would happen.
const pretend = (showToast: Toast, name: string, how: "call" | "message") => showToast(`In real use, this would ${how} ${name}. The demo contacts nobody.`);

/** Security's one job: reach the right flat quickly. */
export function Gate({ c, showToast }: { c: Complex; showToast: Toast }) {
  const [typed, setTyped] = useState("");
  const found = findFlats(c, typed);
  return (
    <div className="mx-auto max-w-2xl">
      <Title text="Who is the visitor for?" />
      <label className="label mt-3">Flat number or name
        <span className="relative block"><Search aria-hidden className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-quiet" /><input type="search" className="field min-h-14 pl-10 text-xl" value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} /></span>
      </label>
      {!typed.trim() && <div className="mt-3 flex flex-wrap gap-2">{["B-304", "Meera"].map((t) => <button key={t} type="button" className="btn btn-outline" onClick={() => setTyped(t)}>Try {t}</button>)}</div>}
      {typed.trim() && found.length === 0 && <p role="status" className="mt-4">No flat or person matches. Please check with the visitor, or ask management.</p>}
      <ul className="mt-4 grid gap-3">
        {found.map((flat) => {
          const people = c.people.filter((p) => p.flat === flat && p.state === "Approved");
          return (
            <li key={flat} className="card overflow-hidden">
              <h2 className="title bg-brand px-4 py-3 text-3xl leading-tight text-on-brand">{c.towers.filter((t) => t.code === flat.split("-")[0]).map(towerName)}, flat {flat.split("-")[1]}</h2>
              {people.length === 0 ? <p className="p-4 text-quiet">Nobody is registered here. Please ask management.</p> : (
                <ul className="divide-y divide-line px-4">{people.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                    <span><strong className="font-semibold">{p.name}</strong><span className="block text-quiet">{p.role}</span></span>
                    <span className="grid grid-cols-2 gap-2 max-sm:w-full">
                      <button type="button" className="btn btn-primary min-h-12" aria-label={`Call ${p.name}`} onClick={() => pretend(showToast, p.name, "call")}><Phone aria-hidden className="size-4" />Call</button>
                      <button type="button" className="btn btn-outline min-h-12" aria-label={`WhatsApp ${p.name}`} onClick={() => pretend(showToast, p.name, "message")}><MessageCircle aria-hidden className="size-4" />WhatsApp</button>
                    </span>
                  </li>
                ))}</ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Help({ c, me, showToast }: { c: Complex; me?: Person; showToast: Toast }) {
  const neighbours = c.people.filter((p) => p.listed && p.state === "Approved" && p.id !== me?.id);
  const row = (id: string | number, name: string, detail: string) => (
    <li key={id} className="flex items-center justify-between gap-3 py-2"><span className="min-w-0 break-words"><strong className="font-semibold">{name}</strong><span className="block text-quiet">{detail}</span></span><button type="button" className="btn btn-outline shrink-0" aria-label={`Contact ${name}`} onClick={() => pretend(showToast, name, "call")}><Phone aria-hidden className="size-4" />Contact</button></li>
  );
  return (
    <div className="mx-auto max-w-5xl">
      <Title text="Help nearby" />
      <p className="mt-3 rounded-(--radius) border-2 border-late p-4"><strong className="block text-xl font-bold text-late">Emergency: 112</strong>Police, fire and ambulance, anywhere in India</p>
      <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-2">
        <section aria-labelledby="services"><h2 id="services" className="title text-lg">Service providers</h2><ul className="mt-1 divide-y divide-line border-y border-line">{c.providers.map((p) => row(p.id, p.name, `${p.job}, ${p.hours}`))}</ul>{c.providers.length === 0 && <p className="mt-2 text-quiet">Management hasn&apos;t added any yet.</p>}</section>
        {me && <section aria-labelledby="neighbours"><h2 id="neighbours" className="title text-lg">Neighbours</h2><ul className="mt-1 divide-y divide-line border-y border-line">{neighbours.map((p) => row(p.id, p.name, `Flat ${p.flat}`))}</ul><p className="mt-2 text-sm text-quiet">Only people who chose to be listed are here.</p></section>}
      </div>
    </div>
  );
}
