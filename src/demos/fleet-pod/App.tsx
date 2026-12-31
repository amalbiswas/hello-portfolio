"use client";

import { ArrowLeft, Check, Copy, ExternalLink, Link2, MessageCircle, Phone, Plus, Printer, ReceiptIndianRupee, Truck } from "lucide-react";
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
import { Notice, Route, Signature, TONES } from "./parts";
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
  else screen = <Office trips={trips} open={trip} bill={view === "bill"} config={config} showToast={showToast} />;

  const forDriver = view === "deliver";
  return (
    <AppShell
      brand={config}
      trade="fleet-pod"
      fonts={barlow.variable}
      tabs={forDriver || view === "driver" ? [] : TABS}
      at={view === "trip" && trip ? (BILLING.includes(status(trip)) ? "#bill" : "") : undefined}
      other={forDriver ? undefined : view === "driver" ? { label: "Office", hash: trip ? `#trip/${trip.id}` : "" } : onRoad && { label: "Driver", hash: `#driver/${onRoad.id}` }}
      onSample={forDriver ? undefined : () => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {screen}
      {toast}
    </AppShell>
  );
}

type OfficeProps = { config: Config; showToast: Toast };

function Office({ trips, open, bill, ...rest }: OfficeProps & { trips: Trip[]; open?: Trip; bill: boolean }) {
  const [adding, setAdding] = useState(false);
  const today = todayInIndia();
  const billing = open ? BILLING.includes(status(open)) : bill;
  const groups = (billing ? BILLING : HELD).map((name) => ({ name, list: trips.filter((t) => status(t) === name).toSorted(byDue) })).filter((g) => g.list.length);
  // A wide screen has room for a trip beside the list, so it never starts empty.
  const beside = open ?? groups[0]?.list[0];

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(24rem,30rem)] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_36rem] print:block">
      <div className={`min-w-0 print:hidden ${open ? "max-lg:hidden" : ""}`}>
        {billing ? <h1 className="text-2xl leading-tight lg:text-3xl">{inr(freightIn(trips, "Ready to bill"))} of freight ready to bill</h1> : <HeldFreight trips={trips} />}
        {!billing && <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setAdding(true)}><Plus aria-hidden className="size-5" />New trip</button></MainAction>}
        {groups.length === 0 && <div className="mt-4"><EmptyState text={billing ? "Trips come here once the proof arrives." : "No trips are waiting."} /></div>}
        {groups.map(({ name, list }) => (
          <section key={name} aria-labelledby={name} className="mt-5">
            <h2 id={name} className="title flex items-center gap-2 text-lg">{TONES[name].bar && <span aria-hidden className={`size-3 rounded-xs ${TONES[name].bar}`} />}{name}</h2>
            <ul className="mt-2 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:overflow-hidden lg:rounded-(--radius) lg:border">
              {list.map((trip) => <li key={trip.id}><TripRow trip={trip} today={today} open={trip === beside} /></li>)}
            </ul>
          </section>
        ))}
      </div>
      {beside && <div className={open ? "min-w-0" : "min-w-0 max-lg:hidden"}><TripPanel key={beside.id} trip={beside} today={today} back={billing ? "#bill" : "#"} {...rest} /></div>}
      {adding && <NewTrip trips={trips} today={today} close={() => setAdding(false)} showToast={rest.showToast} />}
    </div>
  );
}

/** The freight not billable yet, split by what is holding it up. */
function HeldFreight({ trips }: { trips: Trip[] }) {
  const parts = HELD.toReversed().map((name) => ({ name, amount: freightIn(trips, name) }));
  const total = parts.reduce((sum, part) => sum + part.amount, 0);
  return (
    <div className="rounded-(--radius) bg-ink p-4 text-white lg:p-5">
      <h1 className="font-(family-name:--body-font) text-base font-semibold">Freight you can&apos;t bill yet<span className="display block text-4xl leading-tight font-extrabold lg:text-5xl">{inr(total)}</span></h1>
      {total > 0 && <div aria-hidden className="mt-2 flex h-3 gap-1 overflow-hidden rounded-xs">{parts.map(({ name, amount }) => amount > 0 && <span key={name} className={`min-w-2 basis-0 ${TONES[name].bar}`} style={{ flexGrow: amount }} />)}</div>}
      <ul className="mt-2 flex flex-wrap gap-x-5 text-sm">{parts.map(({ name, amount }) => <li key={name} className="flex items-center gap-1.5"><span aria-hidden className={`size-2.5 rounded-xs ${TONES[name].bar}`} />{name} <strong className="font-bold">{inr(amount)}</strong></li>)}</ul>
    </div>
  );
}

function StatusPill({ trip }: { trip: Trip }) {
  const now = status(trip);
  return <span className={`pill ${TONES[now].pill}`}>{now === "Needs a call" ? problem(trip, trip.proof!) : now}</span>;
}

function TripRow({ trip, today, open }: { trip: Trip; today: string; open: boolean }) {
  const now = status(trip);
  return (
    <a href={`#trip/${trip.id}`} aria-current={open ? "true" : undefined} className="block px-4 py-3 hover:bg-ink/5 lg:aria-current:bg-brand/10">
      <Route load={trip} done={!!trip.proof} />
      <span className="mt-1 flex items-end justify-between gap-3">
        <span className="min-w-0 text-quiet">LR {trip.lr}, {trip.packages} packages<span className="block break-words">{trip.customer}</span></span>
        <span className="shrink-0 text-right">
          <strong className="block text-lg leading-tight font-bold">{inr(trip.freight)}</strong>
          {now === "Needs a call" ? <span className="font-semibold text-late">{problem(trip, trip.proof!)}</span> : !trip.proof && <span className={trip.due < today ? "font-semibold text-late" : "text-quiet"}>{trip.due < today ? dueText(trip, today).replace("Due", "Was due") : dueText(trip, today)}</span>}
        </span>
      </span>
    </a>
  );
}

function TripPanel({ trip, today, back, config, showToast }: OfficeProps & { trip: Trip; today: string; back: string }) {
  const { proof } = trip;
  const now = status(trip);
  return (
    <section aria-labelledby="trip">
      <a href={back} className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10 lg:hidden print:hidden"><ArrowLeft aria-hidden className="size-4" />{back === "#" ? "All trips" : "Ready to bill"}</a>
      <div className="card p-4 lg:p-5 print:border-0 print:p-0">
        <p className="mb-4 hidden text-2xl font-extrabold print:block">{config.companyName}: proof of delivery</p>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="trip" className="title text-2xl">LR {trip.lr}</h2><span className="print:hidden"><StatusPill trip={trip} /></span></div>
        <div className="mt-3"><Route load={trip} done={!!proof} /></div>
        {now === "Needs a call" && <p className="mt-4 flex items-start gap-2 rounded-(--radius) bg-red-50 p-3 font-bold text-red-900 print:hidden"><Phone aria-hidden className="mt-1 size-4 shrink-0" />Call the customer before you bill</p>}
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <Fact name="Customer">{trip.customer}</Fact>
          <Fact name="Goods">{trip.packages} packages, {trip.goods}</Fact>
          <Fact name="Vehicle">{trip.vehicle}</Fact>
          <Fact name="Freight">{inr(trip.freight)}</Fact>
          {!proof && <Fact name="Delivery"><span className={trip.due < today ? "text-late" : ""}>{dueText(trip, today)}</span></Fact>}
          {proof && (
            <>
              <Fact name="Delivered">{deliveredAt(proof)}</Fact>
              <Fact name="Received">{proof.received} of {trip.packages} packages</Fact>
              <Fact name="Received by">{proof.receiver}</Fact>
              {proof.note && <Fact name="Driver's note">{proof.note}</Fact>}
            </>
          )}
        </dl>
        {proof ? (
          <>
            {now === "Needs a call" && <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => showToast(`LR ${trip.lr} is ready to bill`, save({ ...trip, settled: true }))}><Check aria-hidden className="size-5" />Settled with the customer</button></MainAction>}
            {now === "Ready to bill" && (
              <>
                <MainAction><a className="btn btn-whatsapp min-h-12 w-full text-base" target="_blank" rel="noreferrer" href={whatsappLink(billMessage(trip, proof, config.companyName))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-5" />Send bill on WhatsApp</a></MainAction>
                <button type="button" className="btn btn-outline mt-3 w-full lg:mt-2 print:hidden" onClick={() => showToast(`LR ${trip.lr} marked as billed`, save({ ...trip, billed: true }))}><Check aria-hidden className="size-4" />Mark as billed</button>
              </>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small and has no address of its own */}
            <img src={proof.photo} alt={`Photo taken when LR ${trip.lr} was delivered`} className="mt-4 w-full rounded-(--radius) border border-line print:mx-auto print:max-h-[110mm] print:w-auto" />
            {proof.signature && <div className="mt-3 border-b border-edge"><Signature path={proof.signature} /></div>}
            <p className="mt-1 text-sm text-quiet">{proof.signature ? `Signed by ${proof.receiver}` : "Not signed on the phone."}</p>
            <button type="button" className="btn btn-outline mt-4 w-full print:hidden" onClick={() => window.print()}><Printer aria-hidden className="size-4" />Print the proof</button>
          </>
        ) : <DriverLink trip={trip} config={config} showToast={showToast} />}
      </div>
    </section>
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
      <div className="mt-5 grid gap-2 border-t border-line pt-4 print:hidden">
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
    <div className="mt-5 border-t border-line pt-4 print:hidden">
      <h3 className="text-lg font-bold">Send it to the driver</h3>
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
