"use client";

import { ArrowLeft, Check, CircleCheck, Copy, ExternalLink, Link2, MessageCircle, Package, Phone, Plus, Printer, ReceiptIndianRupee, TriangleAlert, Truck } from "lucide-react";
import { Barlow } from "next/font/google";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { inr, todayInIndia } from "@/shared/format";
import { createLocalStore, matches, parseAs, put, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, MAX_FREIGHT, MAX_PACKAGES } from "./config";
import { Delivery, SharedDelivery } from "./Driver";
import { billMessage, deliver, deliveredAt, driverMessage, dueText, freightIn, linkOpen, problem, sampleTrips, status, type Proof, type Status, type Trip } from "./logic";
import { Notice, Signature, Stops, TONES } from "./parts";
import { PROOF, readProofs, shareTrip } from "./shared";
import "./theme.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-barlow", preload: false });

type Config = typeof defaultConfig;
type Toast = (text: string, undo?: () => void) => void;

const TABS = [
  { hash: "", label: "Trips", icon: Truck },
  { hash: "#bill", label: "Ready to bill", icon: ReceiptIndianRupee },
];
/** What each tab holds. */
const HELD: Status[] = ["Needs a call", "Waiting for proof"];
const BILLING: Status[] = ["Ready to bill", "Billed"];

const store = createLocalStore<Trip[]>(
  "fleet-pod-demo",
  parseAs<Trip[]>([{
    id: "number", lr: "number", origin: "string", destination: "string", customer: "string", vehicle: "string", goods: "string", packages: "number",
    freight: "number", due: (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v), token: "string", sharedAt: "string", settled: "boolean", billed: "boolean",
    proof: (v) => v === null || matches(v, { at: (at: unknown) => typeof at === "string" && !Number.isNaN(Date.parse(at)), ...PROOF }),
  }]),
  () => sampleTrips(todayInIndia()),
);

const save = (trip: Trip) => put(store, trip);
const byDue = (a: Trip, b: Trip) => a.due.localeCompare(b.due);

const CHECK_EVERY = 4000;
/** The database answers for this many trips at a time. */
const CHECK_MOST = 20;

export default function FleetPod({ config = defaultConfig }: { config?: Config }) {
  const trips = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  const waiting = (trips ?? []).filter((t) => linkOpen(t)).slice(-CHECK_MOST).map((t) => t.token).join();

  const receive = useEffectEvent((proofs: { token: string; proof: Proof }[]) => {
    if (!trips) return;
    const changed = trips.map((trip) => {
      const found = proofs.find((p) => p.token === trip.token);
      return found ? deliver(trip, found.proof) : trip;
    });
    const arrived = changed.filter((trip, i) => trip !== trips[i]);
    if (!arrived.length) return;
    store.set(changed);
    showToast(arrived.map((t) => `LR ${t.lr}: ${status(t) === "Ready to bill" ? "delivered and ready to bill" : "delivered, needs a call"}`).join(". "));
  });

  useEffect(() => {
    if (!waiting) return;
    const check = () => {
      // A missed check is harmless: the next one picks the proof up.
      if (!document.hidden) readProofs(waiting.split(",")).then(receive, () => {});
    };
    check();
    const timer = setInterval(check, CHECK_EVERY);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [waiting]);

  if (!trips) return <p className="p-8">Opening the office…</p>;

  const trip = trips.find((t) => String(t.id) === id);
  const onRoad = trip && !trip.proof ? trip : trips.filter((t) => !t.proof).toSorted(byDue)[0];

  let screen;
  if (view === "deliver") screen = <SharedDelivery key={id} token={id ?? ""} />;
  else if (view === "driver" && trip)
    screen = (
      <Delivery key={trip.id} load={trip} delivered={trip.proof} draftKey={`trip-${trip.id}`} send={(proof) => { save(deliver(trip, { ...proof, at: new Date().toISOString() })); }}>
        <a href={`#trip/${trip.id}`} className="btn btn-primary mt-4 min-h-13 w-full text-base">See what the office sees</a>
      </Delivery>
    );
  else if (view && view !== "bill" && !trip)
    screen = <Notice title="This trip isn't in the demo" text="It may have been cleared when the sample data was loaded again."><a href="#" className="btn btn-primary mt-4">Back to all trips</a></Notice>;
  else if (view === "bill") screen = <Billing trips={trips} config={config} showToast={showToast} />;
  else if (trip) screen = <TripPage key={trip.id} trip={trip} config={config} showToast={showToast} />;
  else screen = <Trips trips={trips} showToast={showToast} />;

  const forDriver = view === "deliver";
  const driving = forDriver || view === "driver";
  return (
    <AppShell
      name={driving ? "ProofHonk driver" : "ProofHonk"}
      brand={config}
      trade="fleet-pod"
      fonts={barlow.variable}
      tabs={driving ? [] : TABS}
      at={view === "trip" && trip ? (BILLING.includes(status(trip)) ? "#bill" : "") : undefined}
      other={forDriver ? undefined : view === "driver" ? { label: "Office", hash: trip ? `#trip/${trip.id}` : "" } : onRoad && { label: "Driver", hash: `#driver/${onRoad.id}` }}
      onSample={forDriver ? undefined : () => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {driving ? <div data-driver>{screen}</div> : screen}
      {toast}
    </AppShell>
  );
}

type OfficeProps = { config: Config; showToast: Toast };

/** Only what the office really knows: no live location is made up. */
function stopsOf(trip: Trip, today: string): Parameters<typeof Stops>[0]["stops"] {
  const { proof } = trip;
  const sent = !!trip.token || !!proof;
  const late = !proof && trip.due < today;
  return [
    { name: trip.origin, text: `${trip.packages} packages loaded`, state: "done" },
    { name: "On the road", text: proof ? trip.vehicle : late ? dueText(trip, today).replace("Due", "Was due") : dueText(trip, today), state: proof ? "done" : "now", late },
    { name: trip.destination, text: proof ? `Delivered ${deliveredAt(proof)}` : trip.customer, state: proof ? "done" : "next" },
    { name: "Proof", text: proof ? problem(trip, proof) || "Photo and count are in" : sent ? "The driver has the link" : "Driver's link not sent yet", state: proof ? (status(trip) === "Needs a call" ? "now" : "done") : "next", late: !!proof && status(trip) === "Needs a call" },
  ];
}

/** Every trip that can't be billed yet, as a card with its road down the middle. */
function Trips({ trips, showToast }: { trips: Trip[]; showToast: Toast }) {
  const [adding, setAdding] = useState(false);
  const today = todayInIndia();
  const open = HELD.flatMap((name) => trips.filter((t) => status(t) === name).toSorted(byDue));
  const held = HELD.reduce((sum, name) => sum + freightIn(trips, name), 0);
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">{open.length} {open.length === 1 ? "trip" : "trips"} to finish</h1>
      <p className="mt-0.5 text-quiet">{held ? `${inr(held)} of freight can't be billed until the proof is in.` : "All freight can be billed."}</p>
      {open.length === 0 && <div className="mt-4"><EmptyState text="No trips are waiting." /></div>}
      <ul className="mt-4 grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        {open.map((trip) => {
          const call = status(trip) === "Needs a call";
          return (
            <li key={trip.id}>
              <a href={`#trip/${trip.id}`} className="block overflow-hidden rounded-(--radius) border border-line bg-surface shadow-sm hover:border-accent">
                <h2 className="flex flex-wrap justify-between gap-x-3 bg-accent px-4 py-3 font-bold text-white"><span>LR {trip.lr}</span><span>{trip.vehicle}</span></h2>
                <div className="p-4"><Stops stops={stopsOf(trip, today)} /></div>
                <p className="mx-4 flex items-center gap-2.5 border-t border-line py-3"><Package aria-hidden className="size-6 shrink-0 text-brand" /><span className="min-w-0 flex-1 leading-tight break-words">{trip.goods}</span><strong className="text-lg font-bold">{inr(trip.freight)}</strong></p>
                <p className={`flex items-center gap-2.5 border-t px-4 py-3 font-semibold ${call ? "border-late/40 bg-red-50 text-late" : "border-[#f0b46a] bg-[#fff6e8] text-warn"}`}>{call ? <Phone aria-hidden className="size-5 shrink-0" /> : <TriangleAlert aria-hidden className="size-5 shrink-0" />}{call ? `Call the customer: ${problem(trip, trip.proof!).toLowerCase()}` : "Waiting for proof of delivery"}</p>
              </a>
            </li>
          );
        })}
      </ul>
      <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base lg:mx-auto lg:mt-6 lg:flex lg:w-96" onClick={() => setAdding(true)}><Plus aria-hidden className="size-5" />New trip</button></MainAction>
      {adding && <NewTrip trips={trips} today={today} close={() => setAdding(false)} showToast={showToast} />}
    </>
  );
}

/** Three figures, then a row for each delivered trip with its bill one press away. */
function Billing({ trips, config, showToast }: OfficeProps & { trips: Trip[] }) {
  const ready = trips.filter((t) => status(t) === "Ready to bill").toSorted(byDue);
  const billed = trips.filter((t) => t.billed).toSorted(byDue);
  const figures = [["Trips ready to bill", ready.length], ["Freight to bill", inr(freightIn(trips, "Ready to bill"))], ["Short or damaged", trips.filter((t) => status(t) === "Needs a call").length]];
  const rows = (list: Trip[]) => (
    <ul className="divide-y divide-line">
      {list.map((trip) => (
        <li key={trip.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 lg:grid-cols-[7rem_1.4fr_1.4fr_8rem_9rem]">
          <a href={`#trip/${trip.id}`} className="-my-2 flex min-h-11 items-center text-lg font-bold underline underline-offset-4">LR {trip.lr}</a>
          <strong className="text-right text-lg font-bold lg:order-4">{inr(trip.freight)}</strong>
          <p className="max-lg:col-span-2"><strong className="block font-semibold">{trip.origin} to {trip.destination}</strong><span className="text-quiet">{trip.customer}</span></p>
          <p className="text-quiet max-lg:col-span-2">Delivered {deliveredAt(trip.proof!)}<span className="flex items-center gap-1.5 font-semibold text-good"><CircleCheck aria-hidden className="size-4" />{trip.proof!.signature ? "Photo and signature in" : "Photo in"}</span></p>
          {trip.billed ? <span className="chip w-fit text-quiet lg:order-5 lg:justify-self-end">Billed</span>
            : <a className="btn btn-primary px-3 max-lg:col-span-2 lg:order-5" target="_blank" rel="noreferrer" aria-label={`Send the bill for LR ${trip.lr}`} href={whatsappLink(billMessage(trip, trip.proof!, config.companyName))} onClick={() => showToast(`LR ${trip.lr} marked as billed`, save({ ...trip, billed: true }))}><MessageCircle aria-hidden className="size-4" />Send the bill</a>}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-2xl leading-tight lg:text-3xl">Ready to bill</h1>
      <dl className="mt-4 grid gap-3 max-sm:grid-cols-2 sm:grid-cols-3 lg:gap-5">{figures.map(([name, value], i) => <div key={name} className={`card p-4 shadow-sm ${i === 1 ? "max-sm:order-first max-sm:col-span-2" : ""}`}><dt className="text-quiet">{name}</dt><dd className="text-3xl leading-tight font-extrabold">{value}</dd></div>)}</dl>
      <section aria-labelledby="ready" className="card mt-5 overflow-hidden shadow-sm">
        <h2 id="ready" className="border-b border-line bg-canvas px-4 py-3 font-bold">Delivered, with proof</h2>
        {ready.length ? rows(ready) : <p className="p-4 text-quiet">Trips come here once the proof arrives.</p>}
      </section>
      {billed.length > 0 && <section aria-labelledby="billed" className="card mt-5 overflow-hidden"><h2 id="billed" className="border-b border-line bg-canvas px-4 py-3 font-bold">Already billed</h2>{rows(billed)}</section>}
    </div>
  );
}

function TripPage({ trip, config, showToast }: OfficeProps & { trip: Trip }) {
  const { proof } = trip;
  const now = status(trip);
  const today = todayInIndia();
  const back = BILLING.includes(now) ? "#bill" : "#";
  return (
    <div className="mx-auto max-w-6xl">
      <a href={back} className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10 print:hidden"><ArrowLeft aria-hidden className="size-4" />{back === "#" ? "All trips" : "Ready to bill"}</a>
      <p className="mb-4 hidden text-2xl font-extrabold print:block">{config.companyName}: proof of delivery</p>
      <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-8 print:block">
        <section aria-labelledby="trip" className="card overflow-hidden shadow-sm print:border-0">
          <h1 id="trip" className="flex flex-wrap justify-between gap-x-3 bg-accent px-4 py-3 text-xl text-white print:bg-white print:px-0 print:text-ink"><span>LR {trip.lr}</span><span>{trip.vehicle}</span></h1>
          <div className="p-4 print:px-0">
            <span className={`chip mb-4 print:hidden ${TONES[now]}`}>{now === "Needs a call" ? problem(trip, proof!) : now}</span>
            <Stops stops={stopsOf(trip, today)} />
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 border-t border-line pt-4">
              <Fact name="Customer">{trip.customer}</Fact>
              <Fact name="Goods">{trip.packages} packages, {trip.goods}</Fact>
              <Fact name="Freight">{inr(trip.freight)}</Fact>
              {proof && <><Fact name="Received">{proof.received} of {trip.packages} packages</Fact><Fact name="Received by">{proof.receiver}</Fact>{proof.note && <Fact name="Driver's note">{proof.note}</Fact>}</>}
            </dl>
          </div>
        </section>
        <section aria-label={proof ? "Proof of delivery" : "Driver's link"} className="card p-4 shadow-sm lg:p-5 print:border-0 print:p-0">
          {proof ? (
            <>
              {now === "Needs a call" && <>
                <p className="mb-4 flex items-start gap-2 rounded-(--radius) bg-red-50 p-3 font-bold text-late print:hidden"><Phone aria-hidden className="mt-1 size-4 shrink-0" />Call the customer before you bill</p>
                <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => showToast(`LR ${trip.lr} is ready to bill`, save({ ...trip, settled: true }))}><Check aria-hidden className="size-5" />Settled with the customer</button></MainAction>
              </>}
              {now === "Ready to bill" && (
                <>
                  <MainAction><a className="btn btn-whatsapp min-h-12 w-full text-base" target="_blank" rel="noreferrer" href={whatsappLink(billMessage(trip, proof, config.companyName))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-5" />Send bill on WhatsApp</a></MainAction>
                  <button type="button" className="btn btn-outline w-full lg:mt-2 print:hidden" onClick={() => showToast(`LR ${trip.lr} marked as billed`, save({ ...trip, billed: true }))}><Check aria-hidden className="size-4" />Mark as billed</button>
                </>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small and has no address of its own */}
              <img src={proof.photo} alt={`Photo taken when LR ${trip.lr} was delivered`} className="mt-4 w-full rounded-(--radius) border border-line print:mx-auto print:max-h-[110mm] print:w-auto" />
              {proof.signature && <div className="mt-3 border-b border-edge"><Signature path={proof.signature} /></div>}
              <p className="mt-1 text-sm text-quiet">{proof.signature ? `Signed by ${proof.receiver}` : "Not signed on the phone."}</p>
              <button type="button" className="btn btn-outline mt-4 w-full print:hidden" onClick={() => window.print()}><Printer aria-hidden className="size-4" />Print the proof</button>
            </>
          ) : <DriverLink trip={trip} config={config} showToast={showToast} />}
        </section>
      </div>
    </div>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return <><dt className="text-quiet">{name}</dt><dd className="min-w-0 font-semibold break-words">{children}</dd></>;
}

function DriverLink({ trip, config, showToast }: OfficeProps & { trip: Trip }) {
  const [making, setMaking] = useState(false);
  const here = <a href={`#driver/${trip.id}`} className="btn btn-outline"><ExternalLink aria-hidden className="size-4" />Open the driver&apos;s page here</a>;

  async function make() {
    setMaking(true);
    try {
      const token = await shareTrip(trip);
      save({ ...trip, token, sharedAt: new Date().toISOString() });
    } catch {
      showToast("The link couldn't be made. You can still open the driver's page here.");
    }
    setMaking(false);
  }

  if (!linkOpen(trip))
    return (
      <div className="grid gap-2">
        <p>{trip.token ? "The driver's link closed after 24 hours. Make a new one to get the proof." : "Send the driver a link. They photograph the signed slip, and it appears here."}</p>
        <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={making} onClick={make}><Link2 aria-hidden className="size-5" />{making ? "Making the link…" : "Create the driver's link"}</button></MainAction>
        {here}
      </div>
    );

  const link = `${window.location.origin}${window.location.pathname}#deliver/${trip.token}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      showToast("Link copied");
    } catch {
      showToast("Copying is blocked here. Use the WhatsApp button instead.");
    }
  }

  return (
    <div>
      <h2 className="text-lg font-bold">Send it to the driver</h2>
      <p className="mt-1 mb-3 text-quiet"><span className="max-lg:hidden">Scan this with another phone, or send the link. </span>The proof appears here within a few seconds. The link works for 24 hours.</p>
      <div className="max-lg:hidden"><QrCode text={link} label="QR code that opens the driver's page" /></div>
      <MainAction><a className="btn btn-whatsapp min-h-12 w-full text-base" target="_blank" rel="noreferrer" href={whatsappLink(driverMessage(trip, config.companyName, link))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-5" />Send on WhatsApp</a></MainAction>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline" onClick={copy}><Copy aria-hidden className="size-4" />Copy link</button>
        <a className="btn btn-outline" target="_blank" rel="noreferrer" href={link}><ExternalLink aria-hidden className="size-4" />Open the page</a>
      </div>
    </div>
  );
}

function NewTrip({ trips, today, close, showToast }: { trips: Trip[]; today: string; close: () => void; showToast: Toast }) {
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name)).trim();
    const id = Math.max(0, ...trips.map((t) => t.id)) + 1;
    store.set([...trips, {
      id, lr: Math.max(4820, ...trips.map((t) => t.lr)) + 1, origin: text("origin"), destination: text("destination"), customer: text("customer"),
      vehicle: text("vehicle").toUpperCase(), goods: text("goods"), packages: Number(text("packages")), freight: Number(text("freight")), due: text("due"),
      token: "", sharedAt: "", proof: null, settled: false, billed: false,
    }]);
    window.location.hash = `trip/${id}`;
    close();
    showToast("Trip added", () => { store.update((all) => all.filter((t) => t.id !== id)); window.location.hash = ""; });
  }

  return (
    <Modal title="New trip" onClose={close}>
      <form onSubmit={add} className="grid grid-cols-2 gap-x-3 gap-y-4">
        <TextField name="origin" label="From" max={40} />
        <TextField name="destination" label="To" max={40} />
        <div className="col-span-2"><TextField name="customer" label="Customer (use a made-up name)" max={60} /></div>
        <TextField name="goods" label="Goods" max={60} placeholder="Auto parts" />
        <NumberField name="packages" label="Packages" max={MAX_PACKAGES} />
        <div className="col-span-2"><TextField name="vehicle" label="Vehicle number (use a made-up one)" max={15} /></div>
        <NumberField name="freight" label="Freight (₹)" max={MAX_FREIGHT} />
        <label className="label">Deliver by<input className="field" name="due" type="date" min={today} defaultValue={today} required /></label>
        <button className="btn btn-primary col-span-2 min-h-12">Add the trip</button>
      </form>
    </Modal>
  );
}

function TextField({ name, label, max, placeholder }: { name: string; label: string; max: number; placeholder?: string }) {
  return <label className="label">{label}<input className="field" name={name} required maxLength={max} placeholder={placeholder} pattern=".*\S.*" title="Please fill this in" /></label>;
}

function NumberField({ name, label, max }: { name: string; label: string; max: number }) {
  return <label className="label">{label}<input className="field" name={name} type="number" inputMode="numeric" min="1" max={max} required /></label>;
}
