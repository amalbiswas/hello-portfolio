"use client";

import { CalendarPlus, Check, Copy, ExternalLink, Handshake, Heart, Lightbulb, Pencil, Search, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { addDays, formatDate, formatTime, todayInIndia } from "@/shared/format";
import { MainAction } from "@/shared/ui/AppShell";
import { EmptyState, Modal } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { whatsappLink } from "@/shared/whatsapp";
import { ANSWERS, MAX_PRICE, RULES, type defaultConfig } from "./config";
import { CustomerForm } from "./forms";
import { closeDeal, forCustomer, linkOpen, matchesFor, money, nextId, priceOf, shortlistMessage, sizeOf, suggestions, usualBrokerage, visitMessage, type Customer, type Desk, type Match, type Place, type Visit } from "./logic";
import { AnswerPill, Fit, Ticks, Picture } from "./parts";
import { shareShortlist } from "./shared";
import { edit, store, type Toast } from "./store";
import { WhatsApp } from "./WhatsApp";

type Asking = { what: "edit" | "send" } | { what: "visit" | "deal"; place: Place } | null;

export function CustomerPanel({ customer, desk, config, showToast }: { customer: Customer; desk: Desk; config: typeof defaultConfig; showToast: Toast }) {
  const found = matchesFor(customer, desk.places);
  const [picked, setPicked] = useState<number[] | null>(null);
  const [view, setView] = useState("Photos");
  const [asking, setAsking] = useState<Asking>(null);
  const today = todayInIndia();
  const { needs, name } = customer;
  // The best three are picked until the broker chooses. A place that stops matching drops out.
  const chosen = found.filter((m) => (picked ?? found.filter((f) => (customer.answers[f.place.id] ?? "Liked") === "Liked").slice(0, RULES.shortlist).map((f) => f.place.id)).includes(m.place.id));
  const ids = chosen.map((m) => m.place.id);
  const placeOf = (id: number) => desk.places.find((p) => p.id === id);
  const wants = [needs.deal === "Rent" ? "Rent" : "Buy", needs.kind, needs.bhk.length > 0 && `${needs.bhk.join(" or ")} BHK`, needs.sqft > 0 && `${needs.sqft.toLocaleString("en-IN")} sq ft or more`, needs.areas.join(" or "), needs.budget > 0 && `Up to ${money(needs.budget)}`, ...needs.must].filter(Boolean).join(", ");
  const places = chosen.length === 1 ? "place" : "places";

  return (
    <section aria-labelledby="customer" className="min-w-0">
      <h1 id="customer" className="min-w-0 text-2xl leading-tight break-words lg:text-3xl">{customer.done ? `The deal with ${name} is closed` : `${found.length || "No"} ${found.length === 1 ? "place" : "places"} for ${name}`}</h1>
      <button type="button" className="mt-3 flex min-h-12 w-full items-center gap-3 rounded-(--control-radius) border border-edge bg-surface px-3 py-2 text-left hover:border-ink" aria-label={`Change what ${name} needs`} onClick={() => setAsking({ what: "edit" })}><Search aria-hidden className="size-5 shrink-0 text-quiet" /><span className="min-w-0 flex-1 leading-snug break-words">{wants}</span><Pencil aria-hidden className="size-4 shrink-0 text-quiet" /></button>
      {(customer.words || customer.note) && <p className="mt-2 max-w-prose text-sm break-words text-quiet">{customer.words && `“${customer.words}” `}{customer.note}</p>}

      {customer.done && <button type="button" className="btn btn-outline mt-3" onClick={() => showToast(`Looking again for ${name}`, edit("customers", customer.id, { done: false }))}>Start looking again</button>}
      {suggestions(customer, desk.places).map((s) => (
        <div key={s.text} className="card mt-3 flex flex-wrap items-center gap-3 border-accent p-3">
          <p className="flex min-w-0 flex-1 basis-56 items-center gap-2"><Lightbulb aria-hidden className="size-5 shrink-0 text-accent" /><span><strong className="font-bold">{s.text}?</strong> Suggested by what they refused.</span></p>
          <div className="flex gap-2"><button type="button" className="btn btn-outline px-3" onClick={() => showToast("Needs changed", edit("customers", customer.id, { needs: s.needs }))}>Yes, change it</button><button type="button" className="btn px-3 text-quiet hover:bg-ink/10" onClick={() => edit("customers", customer.id, { ignored: [...customer.ignored, s.text] })}>Ignore</button></div>
        </div>
      ))}
      <Visits customer={customer} placeOf={placeOf} firm={config.companyName} today={today} showToast={showToast} />

      {found.length === 0 ? <div className="mt-4"><EmptyState text="No place suits these needs yet. New ones will show up here." action="Edit needs" onAction={() => setAsking({ what: "edit" })} /></div> : (
        <>
          <div role="group" aria-label="Show as" className="mt-4 flex gap-5 border-b border-line">
            {["Photos", "Needs", "Compare"].map((v) => <button key={v} type="button" aria-pressed={view === v} className="-mb-px min-h-11 border-b-3 border-transparent font-semibold text-quiet hover:text-ink aria-pressed:border-brand aria-pressed:text-ink" onClick={() => setView(v)}>{v}</button>)}
          </div>
          {view === "Compare" ? chosen.length ? <Compare chosen={chosen} /> : <p className="mt-4 text-quiet">Shortlist the places you want to compare.</p> : view === "Needs" ? <NeedsBeside needs={needs} found={found} /> : (
            <ol className="mt-4 grid gap-5 xl:grid-cols-2 2xl:grid-cols-3">
              {found.map(({ place, cells, ticks }) => {
                const on = ids.includes(place.id);
                const said = customer.answers[place.id];
                return (
                  <li key={place.id} className="card flex flex-col overflow-hidden shadow-sm">
                    <a href={`#property/${place.id}`} className="group block">
                      <span className="relative block"><Picture place={place} className="aspect-3/2 w-full" /><Fit ticks={ticks} of={cells.length} /></span>
                      <span className="block px-4 pt-3 text-lg leading-snug font-bold"><span className="break-words group-hover:underline">{place.title}</span><span className="block">{priceOf(place)}, {sizeOf(place)}</span></span>
                      <span className="block px-4 text-quiet">{place.area}</span>
                    </a>
                    <div className="flex flex-1 flex-col px-4 pt-2 pb-3">
                      <Ticks cells={cells} />
                      {said && <p className="mt-2 text-sm text-quiet">{name} said: <AnswerPill answer={said} /></p>}
                      <div className="mt-auto flex flex-wrap items-center gap-1 pt-3">
                        <button type="button" aria-pressed={on} disabled={!on && ids.length >= RULES.shortlist} onClick={() => setPicked(on ? ids.filter((i) => i !== place.id) : [...ids, place.id])} className="btn mr-auto border-edge bg-surface px-3 hover:border-ink aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"><Heart aria-hidden className={`size-4 ${on ? "fill-current" : ""}`} />{on ? "Shortlisted" : "Shortlist"}</button>
                        <button type="button" className="btn px-2.5 hover:bg-ink/10" onClick={() => setAsking({ what: "visit", place })}><CalendarPlus aria-hidden className="size-4" />Visit</button>
                        <button type="button" className="btn px-2.5 hover:bg-ink/10" onClick={() => setAsking({ what: "deal", place })}><Handshake aria-hidden className="size-4" />Close deal</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {!customer.done && (
            <div className="lg:sticky lg:bottom-0 lg:bg-canvas lg:pb-3"><MainAction>
              <button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={!chosen.length} onClick={() => setAsking({ what: "send" })}><Send aria-hidden className="size-5" /><span className="min-w-0 truncate">{chosen.length ? `Send ${chosen.length} ${places} to ${name}` : "Shortlist up to 3 places to send"}</span></button>
            </MainAction></div>
          )}
        </>
      )}

      {asking?.what === "send" && <Modal title={`Send ${chosen.length} ${places} to ${name}`} onClose={() => setAsking(null)}><Share customer={customer} chosen={chosen} firm={config.companyName} showToast={showToast} /></Modal>}
      {asking?.what === "edit" && <CustomerForm customer={customer} close={() => setAsking(null)} saved={() => { setAsking(null); setPicked(null); showToast("Needs changed", () => edit("customers", customer.id, customer)); }} />}
      {asking?.what === "visit" && <PlanVisit customer={customer} place={asking.place} today={today} close={() => setAsking(null)} showToast={showToast} />}
      {asking?.what === "deal" && <CloseDeal customer={customer} place={asking.place} today={today} close={() => setAsking(null)} showToast={showToast} />}
    </section>
  );
}

/** What was asked for on the left, and how far the best three meet it on the right. */
function NeedsBeside({ needs, found }: { needs: Customer["needs"]; found: Match[] }) {
  const asked = [[needs.deal === "Rent" ? "To rent" : "To buy", [needs.bhk.length > 0 && `${needs.bhk.join(" or ")} BHK`, needs.kind].filter(Boolean).join(" ") || "Any kind"], ["Location", needs.areas.join(" or ")], ["Budget", needs.budget > 0 && `Up to ${money(needs.budget)}`], ["Size", needs.sqft > 0 && `${needs.sqft.toLocaleString("en-IN")} sq ft or more`], ["Must have", needs.must.join(", ")]].filter(([, value]) => value);
  return (
    <div className="mt-4 grid grid-cols-2 lg:grid-cols-[1fr_2fr]">
      <section aria-labelledby="asked" className="pr-4"><h2 id="asked" className="font-bold">What they need</h2>
        <dl className="mt-3 grid gap-3">{asked.map(([name, value]) => <div key={String(name)} className="grid grid-cols-[auto_1fr] gap-x-2"><Check aria-hidden className="mt-0.5 size-5 text-brand" /><dt className="text-quiet">{name}</dt><dd className="col-start-2 font-semibold break-words">{value}</dd></div>)}</dl>
      </section>
      <section aria-labelledby="best" className="border-l border-line pl-4"><h2 id="best" className="font-bold">Best three places</h2>
        <ol className="mt-3 divide-y divide-line">
          {found.slice(0, 3).map(({ place, cells, ticks }, i) => (
            <li key={place.id} className="py-3 first:pt-0"><p className="leading-snug font-bold break-words">{i + 1}. {place.title}</p><p>{money(place.price)}</p>
              <p className="text-sm text-quiet">{ticks === cells.length ? `All ${ticks} needs met` : `${ticks} of ${cells.length} needs met. Not met: ${cells.filter((c) => !c.ok).map((c) => c.label).join(", ")}`}</p>
              <a href={`#property/${place.id}`} className="btn btn-primary mt-2" aria-label={`View ${place.title}`}>View</a></li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Share({ customer, chosen, firm, showToast }: { customer: Customer; chosen: Match[]; firm: string; showToast: Toast }) {
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState("");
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
      setCopied("Link copied");
    } catch {
      setCopied("The link couldn't be copied. Use WhatsApp or the code.");
    }
  }

  if (link)
    return (
      <div className="grid gap-2">
        <p role="status">The link is ready. It opens on any phone for 24 hours, and the answers come back here by themselves.</p>
        <WhatsApp className="mt-1 min-h-12 text-base" label="Send on WhatsApp" phone={customer.phone} text={shortlistMessage(customer, places, link, firm)} showToast={showToast} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-outline px-2" onClick={copy}><Copy aria-hidden className="size-4" />Copy link</button>
          <a className="btn btn-outline px-2" href={link} target="_blank" rel="noreferrer"><ExternalLink aria-hidden className="size-4" />Open it</a>
        </div>
        <p role="status" className="text-sm font-semibold">{copied}</p>
        <div className="justify-self-center max-lg:hidden"><QrCode text={link} label="Code that opens the shortlist on a phone" /></div>
      </div>
    );
  return (
    <>
      <ul className="font-semibold">{places.map((p) => <li key={p.id} className="flex justify-between gap-3 py-0.5"><span className="min-w-0 break-words">{p.title}</span><span className="shrink-0">{p.price.replace(" a month", "")}</span></li>)}</ul>
      <p className="mt-3 text-sm text-quiet">{customer.name} sees the pictures, area and price, never the owner or the exact address. The link is kept online for up to 24 hours, so use made-up details.</p>
      {state === "failed" && <p role="alert" className="mt-3 font-semibold text-late">The link couldn&apos;t be made. Try again, or <a className="underline" target="_blank" rel="noreferrer" href={whatsappLink(shortlistMessage(customer, places, "", firm), customer.phone)}>send the list as text</a>.</p>}
      <button type="button" className="btn btn-primary mt-4 min-h-12 w-full text-base" disabled={state === "sending"} onClick={share}>{state === "sending" ? "Making the link…" : "Make the link"}</button>
      <a href={`#view/${customer.id}/${chosen.map((m) => m.place.id).join("-")}`} className="btn btn-outline mt-2 w-full">See what {customer.name} sees</a>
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

function Visits({ customer, placeOf, firm, today, showToast }: { customer: Customer; placeOf: (id: number) => Place | undefined; firm: string; today: string; showToast: Toast }) {
  const change = (text: string, visits: Visit[], more: Partial<Customer> = {}) => showToast(text, edit("customers", customer.id, { visits, ...more }));
  if (!customer.visits.length) return null;
  return (
    <section aria-labelledby="visits" className="card mt-3 divide-y divide-line">
      <h2 id="visits" className="px-4 py-2 font-bold">Site visits</h2>
      {customer.visits.toSorted((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map((visit) => {
        const place = placeOf(visit.placeId);
        if (!place) return null;
        const others = customer.visits.filter((v) => v !== visit);
        return (
          <div key={visit.id} className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p><strong className="font-bold">{place.title}</strong><span className="block text-quiet">{formatDate(visit.date)} at {formatTime(visit.time)}</span></p>{visit.outcome && <AnswerPill answer={visit.outcome} />}</div>
            {!visit.outcome && (visit.date <= today ? (
              <div role="group" aria-label={`What did ${customer.name} say about ${place.title}?`} className="mt-2"><p className="text-sm font-semibold">What did they say?</p><div className="mt-1 flex flex-wrap gap-2">{ANSWERS.map((a) => <button key={a} type="button" className="btn btn-outline px-3" onClick={() => change("Answer saved", [...others, { ...visit, outcome: a }], { answers: { ...customer.answers, [place.id]: a } })}>{a === "Liked" ? "Liked it" : a}</button>)}</div></div>
            ) : null)}
            {!visit.outcome && <div className="mt-2 flex flex-wrap gap-2"><WhatsApp className="px-3" label="Confirm visit" phone={customer.phone} text={visitMessage(customer, visit, place, firm)} showToast={showToast} /><button type="button" className="btn px-3 text-late hover:bg-late/10" onClick={() => change("Visit cancelled", others)}>Cancel visit</button></div>}
          </div>
        );
      })}
    </section>
  );
}

function PlanVisit({ customer, place, today, close, showToast }: { customer: Customer; place: Place; today: string; close: () => void; showToast: Toast }) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const undo = edit("customers", customer.id, { visits: [...customer.visits, { id: nextId(customer.visits), placeId: place.id, date: String(form.get("date")), time: String(form.get("time")), outcome: "" }] });
    showToast("Visit planned", undo);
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

function CloseDeal({ customer, place, today, close, showToast }: { customer: Customer; place: Place; today: string; close: () => void; showToast: Toast }) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    let before: Desk | undefined;
    store.update((desk) => { before = desk; return closeDeal(desk, customer, place, { owner: Number(form.get("owner")), customer: Number(form.get("customer")), due: String(form.get("due")) }); });
    showToast("Deal closed. The brokerage is under Money.", () => before && store.set(before));
    close();
  }
  const amount = { className: "field", type: "number", inputMode: "numeric", min: "0", max: MAX_PRICE, required: true, defaultValue: usualBrokerage(place) } as const;
  return (
    <Modal title={`Close the deal on ${place.title}`} onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        <p className="text-quiet">The place comes off your list. Change the brokerage to what you agreed.</p>
        <label className="label">From {customer.name} (₹)<input name="customer" {...amount} /></label>
        <label className="label">From the owner, {place.owner} (₹)<input name="owner" {...amount} /></label>
        <label className="label">Due on<input className="field" name="due" type="date" min={today} defaultValue={addDays(today, 7)} required /></label>
        <button className="btn btn-primary min-h-12">Close deal</button>
      </form>
    </Modal>
  );
}
