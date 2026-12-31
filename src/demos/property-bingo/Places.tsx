"use client";

import { ArrowLeft, Check, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { formatDate, todayInIndia } from "@/shared/format";
import { EmptyState } from "@/shared/ui/kit";
import { PlaceForm } from "./forms";
import { customersFor, isStale, priceOf, sizeOf, staleMessage, type Desk, type Place } from "./logic";
import { BingoCard, Picture } from "./parts";
import { edit } from "./store";
import { WhatsApp } from "./WhatsApp";

const goTo = (hash: string) => { window.location.hash = hash; };

type Rest = { desk: Desk; firm: string; showToast: (text: string) => void };

export function Places({ desk, showToast }: Omit<Rest, "firm">) {
  const [adding, setAdding] = useState(false);
  const [only, setOnly] = useState("open");
  const today = todayInIndia();
  const shown = desk.places.filter((p) => (only === "closed" ? !p.open : p.open && (only === "open" || p.deal === only)));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl leading-tight">Properties</h1><button type="button" className="btn btn-primary" onClick={() => setAdding(true)}><Plus aria-hidden className="size-4" />Add property</button></div>
      <label className="label mt-4 max-w-xs">Show<select className="field" value={only} onChange={(e) => setOnly(e.target.value)}><option value="open">All available</option><option value="Rent">For rent</option><option value="Sale">For sale</option><option value="closed">Off the list</option></select></label>
      {shown.length === 0 ? <div className="mt-4"><EmptyState text="No properties here." /></div> : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {shown.map((p) => {
            const suits = customersFor(p, desk.customers).length;
            return (
              <li key={p.id}>
                <a href={`#property/${p.id}`} className="card flex h-full flex-col overflow-hidden hover:border-ink">
                  <Picture place={p} className="aspect-5/2 w-full" />
                  <span className="flex flex-1 flex-col p-4"><strong className="text-lg leading-tight font-bold break-words">{p.title}</strong><span className="text-quiet">{p.area}. {sizeOf(p)}</span><span className="font-bold">{priceOf(p)}</span>
                    <span className="mt-auto flex flex-wrap gap-2 pt-3">{suits > 0 && <span className="pill bg-lime-100 text-lime-950">Suits {suits} {suits === 1 ? "customer" : "customers"}</span>}{isStale(p, today) && <span className="pill bg-orange-100 text-orange-950">Ask the owner</span>}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {adding && <PlaceForm close={() => setAdding(false)} saved={(id) => { setAdding(false); goTo(`property/${id}`); showToast("Property added"); }} />}
    </>
  );
}

export function PlacePage({ place, desk, firm, showToast }: Rest & { place: Place }) {
  const [editing, setEditing] = useState(false);
  const today = todayInIndia();
  const suits = customersFor(place, desk.customers);
  const confirm = () => { edit("places", place.id, { confirmedOn: today, open: true }); showToast("Marked as available today"); };
  return (
    <div className="mx-auto max-w-6xl">
      <a href="#properties" className="btn -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />All properties</a>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="card overflow-hidden">
          <Picture place={place} className="aspect-3/2 w-full" />
          <div className="p-4">
            <h1 className="text-3xl leading-tight break-words">{place.title}</h1>
            <p className="text-quiet">{place.area}. {sizeOf(place)}</p><p className="display mt-1 text-2xl">{priceOf(place)}</p>
            {place.features.length > 0 && <p className="mt-2">{place.features.join(", ")}</p>}
            <div className="mt-4 rounded-md border border-line bg-canvas p-3"><h2 className="font-bold">Only for you</h2><p className="break-words">{place.owner}{place.ownerPhone && `, +${place.ownerPhone}`}</p><p className="break-words text-quiet">{place.address || "No address saved"}</p></div>
            <p className={`mt-4 font-semibold ${isStale(place, today) ? "text-late" : ""}`}>{place.open ? `Owner last confirmed on ${formatDate(place.confirmedOn)}` : "This property is off your list."}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {place.open && <WhatsApp className="px-3" label="Ask the owner" phone={place.ownerPhone} text={staleMessage(place, firm)} showToast={showToast} />}
              <button type="button" className="btn btn-outline px-3" onClick={confirm}><Check aria-hidden className="size-4" />{place.open ? "Still available" : "Available again"}</button>
              <button type="button" className="btn btn-outline px-3" onClick={() => setEditing(true)}><Pencil aria-hidden className="size-4" />Edit</button>
              {place.open && <button type="button" className="btn px-3 text-late hover:bg-late/10" onClick={() => { edit("places", place.id, { open: false }); showToast("Taken off the list"); }}>Take it off</button>}
            </div>
          </div>
        </div>
        <section aria-labelledby="suits">
          <h2 id="suits" className="title text-xl">{suits.length ? `Suits ${suits.length} of your customers` : "Who it suits"}</h2>
          {suits.length === 0 ? <p className="card mt-3 p-4 text-quiet">{place.open ? "No saved customer needs this yet. It will be matched to every new one." : "Properties off the list aren't matched."}</p> : (
            <ul className="mt-3 grid gap-3">{suits.map(({ customer, match }) => <li key={customer.id} className="card p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><strong className="text-lg font-bold break-words">{customer.name}</strong><a href={`#customer/${customer.id}`} className="btn btn-outline px-3">Open customer</a></div><BingoCard cells={match.cells} /></li>)}</ul>
          )}
        </section>
      </div>
      {editing && <PlaceForm place={place} close={() => setEditing(false)} saved={() => { setEditing(false); showToast("Changes saved"); }} />}
    </div>
  );
}
