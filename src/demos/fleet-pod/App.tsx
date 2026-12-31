"use client";

import { ArrowLeft, Check, Copy, ExternalLink, Link2, MessageCircle, Phone, Plus, Printer } from "lucide-react";
import { Barlow } from "next/font/google";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { inr, todayInIndia } from "@/shared/format";
import { createLocalStore, matches, parseAs, useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { QrCode } from "@/shared/ui/UpiModal";
import { whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, MAX_FREIGHT, MAX_PACKAGES } from "./config";
import { Delivery, SharedDelivery } from "./Driver";
import { billMessage, deliver, deliveredAt, driverMessage, dueText, freightIn, linkOpen, problem, sampleTrips, status, STATUSES, type Proof, type Status, type Trip } from "./logic";
import { Notice, Route, Signature, TONES } from "./parts";
import { PROOF, readProofs, shareTrip } from "./shared";
import "./theme.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-barlow" });

type Config = typeof defaultConfig;

const store = createLocalStore<Trip[]>(
  "fleet-pod-demo",
  parseAs<Trip[]>([{
    id: "number", lr: "number", origin: "string", destination: "string", customer: "string", vehicle: "string", goods: "string", packages: "number",
    freight: "number", due: (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v), token: "string", sharedAt: "string", settled: "boolean", billed: "boolean",
    proof: (v) => v === null || matches(v, { at: (at: unknown) => typeof at === "string" && !Number.isNaN(Date.parse(at)), ...PROOF }),
  }]),
  () => sampleTrips(todayInIndia()),
);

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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, id]);

  if (!trips) return <p className="p-8">Opening the office…</p>;

  const trip = trips.find((t) => String(t.id) === id);
  const update = (changed: Trip) => store.set(trips.map((t) => (t.id === changed.id ? changed : t)));

  let screen;
  if (view === "deliver") screen = <SharedDelivery key={id} token={id ?? ""} />;
  else if (view === "driver" && trip)
    screen = (
      <Delivery key={trip.id} load={trip} delivered={trip.proof} draftKey={`trip-${trip.id}`} send={(proof) => update(deliver(trip, { ...proof, at: new Date().toISOString() }))}>
        <a href={`#trip/${trip.id}`} className="btn btn-primary mt-4 min-h-13 w-full text-base">See what the office sees</a>
      </Delivery>
    );
  else if (view && !trip)
    screen = <Notice title="This trip isn't in the demo" text="It may have been cleared when the sample data was loaded again."><a href="#" className="btn btn-primary mt-4">Back to all trips</a></Notice>;
  else screen = <Office trips={trips} open={trip} config={config} update={update} showToast={showToast} />;

  const forDriver = view === "deliver";
  return (
    <DemoShell
      brand={config}
      trade="fleet-pod"
      fonts={barlow.variable}
      tagline={forDriver ? "Proof of delivery" : "Trips, proof of delivery and freight"}
      onSample={forDriver ? undefined : () => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
      controls={view === "driver" && trip && <a href={`#trip/${trip.id}`} className="btn btn-outline"><ArrowLeft aria-hidden className="size-4" />Office</a>}
    >
      {screen}
      {toast}
    </DemoShell>
  );
}

type OfficeProps = { config: Config; update: (trip: Trip) => void; showToast: (text: string) => void };

function Office({ trips, open, ...rest }: OfficeProps & { trips: Trip[]; open?: Trip }) {
  const [only, setOnly] = useState<Status | null>(null);
  const [adding, setAdding] = useState(false);
  const today = todayInIndia();
  const shown = trips.filter((t) => !only || status(t) === only).toSorted((a, b) => STATUSES.indexOf(status(a)) - STATUSES.indexOf(status(b)) || a.due.localeCompare(b.due));
  // A wide screen has room for a trip beside the list, so it never starts empty.
  const beside = open ?? shown[0];

  return (
    <>
      <div className={`print:hidden ${open ? "max-lg:hidden" : ""}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl leading-tight">Freight to collect</h1>
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}><Plus aria-hidden className="size-4" />New trip</button>
        </div>
        <FreightBar trips={trips} only={only} choose={setOnly} />
      </div>
      <div className={`mt-5 grid grid-cols-1 items-start gap-5 ${open ? "max-lg:-mt-3" : ""} lg:grid-cols-[1fr_minmax(24rem,30rem)] 2xl:grid-cols-[1fr_36rem] print:mt-0 print:block`}>
        <section aria-label="Trips" className={`print:hidden ${open ? "max-lg:hidden" : ""}`}>
          {only && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{only}</h2><button type="button" className="btn btn-outline" onClick={() => setOnly(null)}>Show all trips</button></div>}
          {shown.length === 0 ? <EmptyState text="No trips here." /> : (
            <ul className="card divide-y divide-line overflow-hidden">
              {shown.map((trip) => <li key={trip.id}><TripRow trip={trip} today={today} open={trip === beside} /></li>)}
            </ul>
          )}
        </section>
        {beside && <div className={open ? "" : "max-lg:hidden"}><TripPanel key={beside.id} trip={beside} today={today} {...rest} /></div>}
      </div>
      {adding && <NewTrip trips={trips} today={today} close={() => setAdding(false)} />}
    </>
  );
}

/** All the freight not billed yet, split by what is holding it up. */
function FreightBar({ trips, only, choose }: { trips: Trip[]; only: Status | null; choose: (status: Status | null) => void }) {
  const parts = STATUSES.slice(0, 3).map((name) => ({ name, amount: freightIn(trips, name) }));
  return (
    <div className="mt-4 rounded-(--radius) bg-ink p-4 pb-2 text-white">
      <div aria-hidden className="flex h-4 gap-1 overflow-hidden rounded-xs">
        {parts.map(({ name, amount }) => amount > 0 && <span key={name} className={`min-w-2 basis-0 ${TONES[name].bar} ${only && only !== name ? "opacity-30" : ""}`} style={{ flexGrow: amount }} />)}
      </div>
      <div role="group" aria-label="Show only" className="mt-2 grid gap-x-3 sm:grid-cols-3">
        {parts.map(({ name, amount }) => (
          <button key={name} type="button" aria-pressed={only === name} onClick={() => choose(only === name ? null : name)} className="flex items-center justify-between gap-x-3 rounded-(--control-radius) px-2 py-2 text-left hover:bg-white/10 aria-pressed:bg-white/15 sm:block">
            <span className="flex items-center gap-2 font-semibold"><span aria-hidden className={`size-3 rounded-xs ${TONES[name].bar}`} />{name}</span>
            <span className="display text-2xl leading-tight lg:text-3xl">{inr(amount)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StatusPill({ trip }: { trip: Trip }) {
  const now = status(trip);
  return <span className={`pill ${TONES[now].pill}`}>{now === "Needs a call" ? problem(trip, trip.proof!) : now}</span>;
}

function TripRow({ trip, today, open }: { trip: Trip; today: string; open: boolean }) {
  return (
    <a href={`#trip/${trip.id}`} className={`grid gap-x-6 gap-y-2 border-l-4 px-4 py-3 hover:bg-ink/5 sm:grid-cols-[1fr_12.5rem] ${open ? "border-transparent lg:border-brand lg:bg-orange-50" : "border-transparent"}`}>
      <span className="min-w-0">
        <Route load={trip} done={!!trip.proof} />
        <span className="mt-1 block text-quiet">LR {trip.lr}, {trip.customer}</span>
      </span>
      <span className="flex items-center justify-between gap-1 sm:flex-col sm:items-end">
        <strong className="text-lg font-bold">{inr(trip.freight)}</strong>
        <span className="flex items-center gap-2">
          {!trip.proof && <span className={`text-sm font-semibold ${trip.due < today ? "text-late" : "text-quiet"}`}>{dueText(trip, today).slice(0, 9)}</span>}
          <StatusPill trip={trip} />
        </span>
      </span>
    </a>
  );
}

function TripPanel({ trip, today, config, update, showToast }: OfficeProps & { trip: Trip; today: string }) {
  const { proof } = trip;
  const now = status(trip);
  return (
    <section aria-labelledby="trip">
      <a href="#" className="btn -ml-3 px-3 text-quiet hover:bg-ink/10 lg:hidden print:hidden"><ArrowLeft aria-hidden className="size-4" />All trips</a>
      <div className="card p-4 lg:p-5 print:border-0 print:p-0">
        <p className="mb-4 hidden text-2xl font-extrabold print:block">{config.companyName}: proof of delivery</p>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="trip" className="title text-2xl">LR {trip.lr}</h2><span className="print:hidden"><StatusPill trip={trip} /></span></div>
        <div className="mt-3"><Route load={trip} done={!!proof} /></div>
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
            {now === "Needs a call" && (
              <div className="mt-4 rounded-(--radius) bg-red-50 p-4 print:hidden">
                <p className="flex items-center gap-2 font-bold text-red-900"><Phone aria-hidden className="size-4" />Call the customer before you bill</p>
                <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => { update({ ...trip, settled: true }); showToast(`LR ${trip.lr} is ready to bill`); }}>Settled with the customer</button>
              </div>
            )}
            {now === "Ready to bill" && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2 print:hidden">
                <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(billMessage(trip, proof, config.companyName))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Send bill on WhatsApp</a>
                <button type="button" className="btn btn-primary" onClick={() => { update({ ...trip, billed: true }); showToast(`LR ${trip.lr} marked as billed`); }}><Check aria-hidden className="size-4" />Mark as billed</button>
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small and has no address of its own */}
            <img src={proof.photo} alt={`Photo taken when LR ${trip.lr} was delivered`} className="mt-4 w-full rounded-(--radius) border border-line print:mx-auto print:max-h-[110mm] print:w-auto" />
            {proof.signature && <div className="mt-3 border-b border-edge"><Signature path={proof.signature} /></div>}
            <p className="mt-1 text-sm text-quiet">{proof.signature ? `Signed by ${proof.receiver}` : "Not signed on the phone."}</p>
            <button type="button" className="btn btn-outline mt-4 w-full print:hidden" onClick={() => window.print()}><Printer aria-hidden className="size-4" />Print the proof</button>
          </>
        ) : <DriverLink trip={trip} config={config} update={update} showToast={showToast} />}
      </div>
    </section>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return <><dt className="text-quiet">{name}</dt><dd className="min-w-0 font-semibold break-words">{children}</dd></>;
}

function DriverLink({ trip, config, update, showToast }: OfficeProps & { trip: Trip }) {
  const [making, setMaking] = useState(false);
  const here = <a href={`#driver/${trip.id}`} className="btn btn-outline"><ExternalLink aria-hidden className="size-4" />Open the driver&apos;s page here</a>;

  async function make() {
    setMaking(true);
    try {
      const token = await shareTrip(trip);
      update({ ...trip, token, sharedAt: new Date().toISOString() });
    } catch {
      showToast("The link couldn't be made. You can still open the driver's page here.");
    }
    setMaking(false);
  }

  if (!linkOpen(trip))
    return (
      <div className="mt-5 grid gap-2 border-t border-line pt-4 print:hidden">
        <p>{trip.token ? "The driver's link closed after 24 hours. Make a new one to get the proof." : "Send the driver a link. They photograph the signed slip, and it appears here."}</p>
        <button type="button" className="btn btn-primary min-h-12 text-base" disabled={making} onClick={make}><Link2 aria-hidden className="size-4" />{making ? "Making the link…" : "Create the driver's link"}</button>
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
      <p className="mt-1 mb-3 text-quiet">Scan this with another phone, or send the link. The proof appears here within a few seconds. The link works for 24 hours.</p>
      <QrCode text={link} label="QR code that opens the driver's page" />
      <div className="mt-4 grid gap-2">
        <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(driverMessage(trip, config.companyName, link))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Send on WhatsApp</a>
        <button type="button" className="btn btn-outline" onClick={copy}><Copy aria-hidden className="size-4" />Copy link</button>
        <a className="btn btn-outline" target="_blank" rel="noreferrer" href={link}><ExternalLink aria-hidden className="size-4" />Open the driver&apos;s page</a>
      </div>
    </div>
  );
}

function NewTrip({ trips, today, close }: { trips: Trip[]; today: string; close: () => void }) {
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
