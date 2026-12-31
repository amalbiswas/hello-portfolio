"use client";

import { ArrowLeft, CalendarPlus, Check, Columns3, Copy, ExternalLink, Handshake, Lightbulb, Pencil, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addDays, formatDate, formatTime, todayInIndia } from "@/shared/format";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { ANSWERS, MAX_PRICE, RULES, type defaultConfig } from "./config";
import { CustomerForm } from "./forms";
import { closeDeal, forCustomer, linkOpen, matchesFor, money, nextId, priceOf, shortlistMessage, sizeOf, suggestions, usualBrokerage, visitMessage, type Customer, type Desk, type Match, type Place, type Visit } from "./logic";
import { AnswerPill, BingoCard, Picture } from "./parts";
import { shareShortlist } from "./shared";
import { edit, store } from "./store";
import { WhatsApp } from "./WhatsApp";

type Asking = { what: "edit" } | { what: "visit" | "deal"; place: Place } | null;

export function CustomerPanel({ customer, desk, config, showToast }: { customer: Customer; desk: Desk; config: typeof defaultConfig; showToast: (text: string) => void }) {
  const found = matchesFor(customer, desk.places);
  const [picked, setPicked] = useState<number[] | null>(null);
  const [comparing, setComparing] = useState(false);
  const [asking, setAsking] = useState<Asking>(null);
  const today = todayInIndia();
  const { needs } = customer;
  // The best three are picked until the broker chooses. A place that stops matching drops out.
  const chosen = found.filter((m) => (picked ?? found.filter((f) => (customer.answers[f.place.id] ?? "Liked") === "Liked").slice(0, RULES.shortlist).map((f) => f.place.id)).includes(m.place.id));
  const ids = chosen.map((m) => m.place.id);
  const placeOf = (id: number) => desk.places.find((p) => p.id === id);
  const wants = [needs.deal === "Rent" ? "Rent" : "Buy", needs.kind, needs.bhk.length > 0 && `${needs.bhk.join(" or ")} BHK`, needs.sqft > 0 && `${needs.sqft.toLocaleString("en-IN")} sq ft or more`, needs.areas.join(" or "), needs.budget > 0 && `Up to ${money(needs.budget)}`, ...needs.must].filter(Boolean);

  return (
    <section aria-labelledby="customer" className="min-w-0">
      <a href="#" className="btn -ml-3 px-3 text-quiet hover:bg-ink/10 lg:hidden"><ArrowLeft aria-hidden className="size-4" />All customers</a>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h1 id="customer" className="text-3xl leading-tight break-words">{customer.name}</h1><p className="mt-1 max-w-prose text-quiet">{wants.join(", ")}{customer.note && `. ${customer.note}`}</p></div>
        <button type="button" className="btn btn-outline" onClick={() => setAsking({ what: "edit" })}><Pencil aria-hidden className="size-4" />Edit needs</button>
      </div>

      {customer.done && <p className="card mt-4 p-4 font-semibold">The deal is closed. <button type="button" className="underline underline-offset-4" onClick={() => edit("customers", customer.id, { done: false })}>Start looking again</button></p>}
      {suggestions(customer, desk.places).map((s) => (
        <div key={s.text} className="card mt-4 flex flex-wrap items-center gap-3 border-accent p-3">
          <p className="flex min-w-0 flex-1 basis-56 items-center gap-2"><Lightbulb aria-hidden className="size-5 shrink-0 text-accent" /><span><strong className="font-bold">{s.text}?</strong> Suggested by what they refused.</span></p>
          <div className="flex gap-2"><button type="button" className="btn btn-primary px-3" onClick={() => { edit("customers", customer.id, { needs: s.needs }); showToast("Needs changed"); }}>Yes, change it</button><button type="button" className="btn btn-outline px-3" onClick={() => edit("customers", customer.id, { ignored: [...customer.ignored, s.text] })}>Ignore</button></div>
        </div>
      ))}
      <Visits customer={customer} placeOf={placeOf} firm={config.companyName} today={today} showToast={showToast} />

      {found.length === 0 ? <div className="mt-5"><EmptyState text="No property suits these needs yet. New ones will show up here." action="Edit needs" onAction={() => setAsking({ what: "edit" })} /></div> : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="title text-xl">{comparing ? `Comparing ${chosen.length}` : `${found.length} ${found.length === 1 ? "match" : "matches"}, best first`}</h2>
            {(chosen.length > 1 || comparing) && <button type="button" className="btn btn-outline" onClick={() => setComparing(!comparing)}><Columns3 aria-hidden className="size-4" />{comparing ? "Back to matches" : `Compare ${chosen.length}`}</button>}
          </div>
          {comparing ? <Compare chosen={chosen} /> : (
            <ol className="mt-3 grid gap-4">
              {found.map((match) => {
                const { place, cells, ticks } = match;
                const on = ids.includes(place.id);
                const said = customer.answers[place.id];
                return (
                  <li key={place.id} className="card overflow-hidden sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] 2xl:grid-cols-[16rem_minmax(0,1fr)]">
                    <Picture place={place} className="aspect-5/2 w-full sm:aspect-auto sm:h-full" />
                    <div className="min-w-0 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0"><h3 className="text-lg leading-tight font-bold break-words"><a href={`#property/${place.id}`} className="hover:underline">{place.title}</a></h3><p className="text-quiet">{place.area}. {sizeOf(place)}</p><p className="font-bold">{priceOf(place)}</p></div>
                        <p className="shrink-0 text-right"><strong className="display text-2xl leading-none whitespace-nowrap">{ticks} of {cells.length}</strong><span className={`block text-sm ${ticks === cells.length ? "font-bold text-brand" : "text-quiet"}`}>{ticks === cells.length ? "Full match" : "needs met"}</span></p>
                      </div>
                      <div className="mt-3"><BingoCard cells={cells} /></div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button type="button" aria-pressed={on} disabled={!on && ids.length >= RULES.shortlist} onClick={() => setPicked(on ? ids.filter((i) => i !== place.id) : [...ids, place.id])} className="btn border-edge px-3 aria-pressed:border-brand aria-pressed:text-brand"><span aria-hidden className={`grid size-5 place-items-center rounded-sm border-2 ${on ? "border-brand bg-brand text-on-brand" : "border-edge"}`}>{on && <Check className="size-3.5" strokeWidth={4} />}</span>In shortlist</button>
                        <button type="button" className="btn px-3 hover:bg-ink/10" onClick={() => setAsking({ what: "visit", place })}><CalendarPlus aria-hidden className="size-4" />Plan visit</button>
                        <button type="button" className="btn px-3 hover:bg-ink/10" onClick={() => setAsking({ what: "deal", place })}><Handshake aria-hidden className="size-4" />Close deal</button>
                        {said && <AnswerPill answer={said} />}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <Share key={ids.join()} customer={customer} chosen={chosen} firm={config.companyName} showToast={showToast} />
        </>
      )}

      {asking?.what === "edit" && <CustomerForm customer={customer} close={() => setAsking(null)} saved={() => { setAsking(null); setPicked(null); showToast("Needs changed"); }} />}
      {asking?.what === "visit" && <PlanVisit customer={customer} place={asking.place} today={today} close={() => setAsking(null)} showToast={showToast} />}
      {asking?.what === "deal" && <CloseDeal customer={customer} place={asking.place} today={today} close={() => setAsking(null)} showToast={showToast} />}
    </section>
  );
}

function Share({ customer, chosen, firm, showToast }: { customer: Customer; chosen: Match[]; firm: string; showToast: (text: string) => void }) {
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  const [link, setLink] = useState("");
  const places = chosen.map(forCustomer);

  async function share() {
    setState("sending");
    try {
      const token = await shareShortlist(customer.name, chosen);
      store.update((desk) => ({ ...desk, customers: desk.customers.map((c) => (c.id === customer.id ? { ...c, links: [...c.links.filter((l) => linkOpen(l)), { token, sharedAt: new Date().toISOString() }] } : c)) }));
      setLink(`${window.location.origin}${window.location.pathname}#shortlist/${token}`);
      setState("ready");
    } catch {
      setState("failed");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      showToast("Link copied");
    } catch {
      showToast("The link couldn't be copied. Use WhatsApp or the code.");
    }
  }

  if (link)
    return (
      <div className="card mt-5 grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          <h2 role="status" className="title text-xl">Shortlist ready</h2>
          <p className="mt-1">{customer.name} can open it on any phone for 24 hours. The answers come back here by themselves.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <WhatsApp label="Send on WhatsApp" phone={customer.phone} text={shortlistMessage(customer, places, link, firm)} showToast={showToast} />
            <button type="button" className="btn btn-outline" onClick={copy}><Copy aria-hidden className="size-4" />Copy link</button>
            <a className="btn btn-outline" href={link} target="_blank" rel="noreferrer"><ExternalLink aria-hidden className="size-4" />Open it</a>
          </div>
        </div>
        <div className="max-sm:hidden"><QrCode text={link} label="Code that opens the shortlist on a phone" /></div>
      </div>
    );
  return (
    <>
      <div className="sticky bottom-0 -mx-4 mt-5 border-t border-line bg-canvas px-4 py-3 lg:mx-0 lg:px-0">
      {state === "failed" && <p role="alert" className="mb-2 font-semibold text-late">The link couldn&apos;t be made. Try again, or <a className="underline" target="_blank" rel="noreferrer" href={`https://wa.me/${customer.phone}?text=${encodeURIComponent(shortlistMessage(customer, places, "", firm))}`}>send the list as text</a>.</p>}
      <button type="button" className="btn btn-primary min-h-13 w-full text-base" disabled={!chosen.length || state === "sending"} onClick={share}><Send aria-hidden className="size-5" />{state === "sending" ? "Making the link…" : chosen.length ? `Share shortlist of ${chosen.length}` : "Pick up to 3 for the shortlist"}</button>
      </div>
      <p className="text-sm text-quiet">The link shows the area and photos, never the owner or the exact address. It is kept online for up to 24 hours, so use made-up details. <a href={`#view/${customer.id}/${chosen.map((m) => m.place.id).join("-")}`} className="font-semibold underline underline-offset-4">See what the customer sees</a></p>
    </>
  );
}

function Compare({ chosen }: { chosen: Match[] }) {
  const cheapest = Math.min(...chosen.map((m) => m.place.price));
  const largest = Math.max(...chosen.map((m) => m.place.sqft));
  const rate = (p: Place) => Math.round(p.price / p.sqft);
  const best = Math.min(...chosen.map((m) => rate(m.place)));
  const mark = (on: boolean, word: string) => on && chosen.length > 1 && <span className="block text-sm font-bold text-brand">{word}</span>;
  const features = [...new Set(chosen.flatMap((m) => m.place.features))];
  const rows: [string, (m: Match) => React.ReactNode][] = [
    ["Needs met", (m) => <strong className="text-lg">{m.ticks} of {m.cells.length}</strong>],
    ["Price", ({ place }) => <>{priceOf(place)}{mark(place.price === cheapest, "Lowest")}</>],
    ["Area", ({ place }) => place.area],
    ["Size", ({ place }) => <>{sizeOf(place)}{mark(place.sqft === largest, "Largest")}</>],
    ["Price per sq ft", ({ place }) => <>{money(rate(place))}{mark(rate(place) === best, "Best value")}</>],
    ...features.map((f): [string, (m: Match) => React.ReactNode] => [f, ({ place }) => (place.features.includes(f) ? <span className="font-bold text-brand">Yes</span> : <span className="text-quiet">No</span>)]),
    ["Owner confirmed", ({ place }) => formatDate(place.confirmedOn)],
  ];
  return (
    <div className="card mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison">
      <table className="w-full min-w-xl table-fixed text-left">
        <thead><tr><th className="w-32 p-3"><span className="sr-only">Fact</span></th>{chosen.map(({ place }) => <th key={place.id} scope="col" className="p-3 align-top"><Picture place={place} className="aspect-3/2 w-full rounded-md" /><span className="mt-2 block font-bold break-words">{place.title}</span></th>)}</tr></thead>
        <tbody>{rows.map(([label, show]) => <tr key={label} className="border-t border-line"><th scope="row" className="p-3 align-top text-sm font-semibold text-quiet">{label}</th>{chosen.map((m) => <td key={m.place.id} className="p-3 align-top break-words">{show(m)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Visits({ customer, placeOf, firm, today, showToast }: { customer: Customer; placeOf: (id: number) => Place | undefined; firm: string; today: string; showToast: (text: string) => void }) {
  const change = (visits: Visit[], more: Partial<Customer> = {}) => edit("customers", customer.id, { visits, ...more });
  if (!customer.visits.length) return null;
  return (
    <section aria-labelledby="visits" className="card mt-4 divide-y divide-line">
      <h2 id="visits" className="px-4 py-3 font-bold">Site visits</h2>
      {customer.visits.toSorted((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map((visit) => {
        const place = placeOf(visit.placeId);
        if (!place) return null;
        const others = customer.visits.filter((v) => v !== visit);
        return (
          <div key={visit.id} className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p><strong className="font-bold">{place.title}</strong><span className="block text-quiet">{formatDate(visit.date)} at {formatTime(visit.time)}</span></p>{visit.outcome && <AnswerPill answer={visit.outcome} />}</div>
            {!visit.outcome && (visit.date <= today ? (
              <div role="group" aria-label={`What did ${customer.name} say about ${place.title}?`} className="mt-2"><p className="text-sm font-semibold">What did they say?</p><div className="mt-1 flex flex-wrap gap-2">{ANSWERS.map((a) => <button key={a} type="button" className="btn btn-outline px-3" onClick={() => { change([...others, { ...visit, outcome: a }], { answers: { ...customer.answers, [place.id]: a } }); showToast("Saved"); }}>{a === "Liked" ? "Liked it" : a}</button>)}</div></div>
            ) : null)}
            {!visit.outcome && <div className="mt-2 flex flex-wrap gap-2"><WhatsApp className="px-3" label="Confirm visit" phone={customer.phone} text={visitMessage(customer, visit, place, firm)} showToast={showToast} /><button type="button" className="btn px-3 text-late hover:bg-late/10" onClick={() => { change(others); showToast("Visit cancelled"); }}>Cancel visit</button></div>}
          </div>
        );
      })}
    </section>
  );
}

function PlanVisit({ customer, place, today, close, showToast }: { customer: Customer; place: Place; today: string; close: () => void; showToast: (text: string) => void }) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    edit("customers", customer.id, { visits: [...customer.visits, { id: nextId(customer.visits), placeId: place.id, date: String(form.get("date")), time: String(form.get("time")), outcome: "" }] });
    showToast("Visit planned");
    close();
  }
  return (
    <Modal title={`Visit ${place.title}`} onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3"><label className="label">Date<input className="field" name="date" type="date" min={today} defaultValue={addDays(today, 1)} required /></label><label className="label">Time<input className="field" name="time" type="time" defaultValue="11:00" required /></label></div>
        {place.address && <p className="text-sm text-quiet">Only for you: {place.address}. Owner: {place.owner}.</p>}
        <button className="btn btn-primary min-h-12">Save visit</button>
      </form>
    </Modal>
  );
}

function CloseDeal({ customer, place, today, close, showToast }: { customer: Customer; place: Place; today: string; close: () => void; showToast: (text: string) => void }) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    store.update((desk) => closeDeal(desk, customer, place, { owner: Number(form.get("owner")), customer: Number(form.get("customer")), due: String(form.get("due")) }));
    showToast("Deal closed. The brokerage is under Money.");
    close();
  }
  const amount = { className: "field", type: "number", inputMode: "numeric", min: "0", max: MAX_PRICE, required: true, defaultValue: usualBrokerage(place) } as const;
  return (
    <Modal title={`Close the deal on ${place.title}`} onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        <p className="text-quiet">The property comes off your list. Change the brokerage to what you agreed.</p>
        <label className="label">From {customer.name} (₹)<input name="customer" {...amount} /></label>
        <label className="label">From the owner, {place.owner} (₹)<input name="owner" {...amount} /></label>
        <label className="label">Due on<input className="field" name="due" type="date" min={today} defaultValue={addDays(today, 7)} required /></label>
        <button className="btn btn-primary min-h-12">Close deal</button>
      </form>
    </Modal>
  );
}
