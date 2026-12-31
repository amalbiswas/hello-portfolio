"use client";

import { ArrowLeft, ArrowRight, BellRing, CalendarClock, Camera, Check, Clock, Copy, ExternalLink, IndianRupee, MessageCircle, Plus, Send, Trash2, Wrench } from "lucide-react";
import { Overpass } from "next/font/google";
import { useEffect, useEffectEvent, useState, type ChangeEvent, type FormEvent } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, put, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { QrCode, UpiModal } from "@/shared/ui/UpiModal";
import { upiLink } from "@/shared/upi";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { CORNERS, DAMAGES, defaultConfig, MAX_ITEMS, MAX_PRICE, REPAIRS, SERVICE_KM } from "./config";
import { EstimateAnswer, Notice, SharedEstimate } from "./Customer";
import {
  answer, approvedItems, bill, estimateMessage, isAnswered, needsYou, nextStage, readyMessage, sampleJobs, serviceDue, serviceMessage, serviceStatus, STAGES,
  type Corner, type Damage, type Job,
} from "./logic";
import { BillTotal, CarMap, DamageList, Plate, StageBar } from "./parts";
import { readEstimates, shareEstimate, type Estimate } from "./shared";
import "./theme.css";

const overpass = Overpass({ subsets: ["latin"], variable: "--font-overpass", preload: false });

type Config = typeof defaultConfig;
type Toast = (text: string, undo?: () => void) => void;

const TABS = [
  { hash: "", label: "Workshop", icon: Wrench },
  { hash: "#service", label: "Service due", icon: CalendarClock },
];

const store = createLocalStore<Job[]>(
  "garage-desk-demo",
  parseAs<Job[]>([{
    id: "number", plate: "string", car: "string", km: "number", customer: "string", phone: "string", token: "string", paid: "boolean",
    stage: (v) => STAGES.includes(v as Job["stage"]),
    corners: (v) => Array.isArray(v) && v.length === 4 && v.every((c: Corner) => DAMAGES.includes(c?.damage) && /^$|^data:image\/jpeg;base64,/.test(c.photo)),
    items: [{ name: "string", price: "number", approved: (v) => v === null || typeof v === "boolean" }],
    handedOver: (v) => typeof v === "string" && /^$|^\d{4}-\d\d-\d\d$/.test(v),
  }]),
  () => sampleJobs(todayInIndia()),
);

const save = (job: Job) => put(store, job);

const CHECK_EVERY = 4000;

export default function GarageDesk({ config = defaultConfig }: { config?: Config }) {
  const jobs = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  const waiting = (jobs ?? []).filter((j) => j.token && j.stage === "Estimate Sent" && !isAnswered(j)).map((j) => j.token).join();

  const receive = useEffectEvent((estimates: Estimate[]) => {
    if (!jobs) return;
    const changed = jobs.map((job) => {
      const approved = estimates.find((e) => e.token === job.token)?.approved;
      return approved ? answer(job, approved) : job;
    });
    const answered = changed.filter((job, i) => job !== jobs[i]);
    if (!answered.length) return;
    store.set(changed);
    showToast(`${answered.map((j) => j.customer).join(", ")} answered the estimate`);
  });

  useEffect(() => {
    if (!waiting) return;
    const check = () => {
      // A missed check is harmless: the next one picks the answer up.
      if (!document.hidden) readEstimates(waiting.split(",")).then(receive, () => {});
    };
    check();
    const timer = setInterval(check, CHECK_EVERY);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [waiting]);

  if (!jobs) return <p className="p-8">Opening the garage…</p>;

  const job = jobs.find((j) => String(j.id) === id);
  const priced = job?.items.length ? job : jobs.find((j) => j.stage === "Estimate Sent");

  let screen;
  if (view === "estimate") screen = <SharedEstimate key={id} token={id ?? ""} garage={config.companyName} />;
  else if (view === "customer" && job?.items.length)
    screen = (
      <EstimateAnswer
        key={job.id} car={job.car} plate={job.plate} damage={job.corners.map((c) => c.damage)} items={job.items}
        approved={isAnswered(job) ? job.items.map((i) => !!i.approved) : null} garage={config.companyName} send={(approved) => { save(answer(job, approved)); }}
      />
    );
  else if (view === "job" && job) screen = <JobPage key={job.id} job={job} config={config} showToast={showToast} />;
  else if (view === "service") screen = <ServiceList jobs={jobs} garage={config.companyName} />;
  else if (view)
    screen = <Notice title="This car isn't in the demo" text="It may have been cleared when the sample data was loaded again."><a href="#" className="btn btn-primary mt-4">Back to the garage</a></Notice>;
  else screen = <Floor jobs={jobs} showToast={showToast} />;

  const forCustomer = view === "estimate";
  return (
    <AppShell
      brand={config}
      trade="garage-desk"
      fonts={overpass.variable}
      tabs={forCustomer || view === "customer" ? [] : TABS}
      at={view === "job" ? (job?.stage === "Handed over" ? "#service" : "") : undefined}
      other={forCustomer ? undefined : view === "customer" ? { label: "Garage", hash: job ? `#job/${job.id}` : "" } : priced && { label: "Customer", hash: `#customer/${priced.id}` }}
      onSample={forCustomer ? undefined : () => {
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

function Floor({ jobs, showToast }: { jobs: Job[]; showToast: Toast }) {
  const [adding, setAdding] = useState(false);
  const here = jobs.filter((j) => j.stage !== "Handed over").toSorted((a, b) => Number(needsYou(b)) - Number(needsYou(a)) || STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage));
  const waiting = here.filter(needsYou).length;
  const first = waiting ? here[0] : undefined;
  const others = first ? here.slice(1) : here;
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-3xl">{waiting ? `${waiting} ${waiting === 1 ? "car is" : "cars are"} waiting for you` : "No car is waiting for you"}</h1>
      <div className="mt-3 grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-8">
        {first && (
          <section aria-label={first.car} className="card p-4 lg:p-6">
            <div className="flex items-center gap-5 lg:gap-8">
              <CarMap damage={first.corners.map((c) => c.damage)} paint={first.id} className="h-52 shrink-0 lg:h-80" />
              <div className="min-w-0">
                <Plate large>{first.plate}</Plate>
                <h2 className="title mt-2 text-2xl leading-tight break-words lg:text-3xl">{first.car}</h2>
                <p className="mb-3 text-quiet">{first.customer}, {first.km.toLocaleString("en-IN")} km</p>
                <DamageList damage={first.corners.map((c) => c.damage)} />
              </div>
            </div>
            <a href={`#job/${first.id}`} className="btn btn-primary mt-4 min-h-12 w-full text-base">{first.stage === "Check-In" ? "Write the estimate" : `See ${first.customer}'s answer`}<ArrowRight aria-hidden className="size-5" /></a>
          </section>
        )}
        <section aria-labelledby="others" className={first ? "" : "lg:col-span-2"}>
          <h2 id="others" className="title text-lg">{first ? "Others in the workshop" : "In the workshop"}</h2>
          {others.length === 0 ? <p className="mt-2 text-quiet">No other cars here.</p> : (
            <ul className="mt-2 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:overflow-hidden lg:rounded-(--radius) lg:border">
              {others.map((job) => (
                <li key={job.id}>
                  <a href={`#job/${job.id}`} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-4 px-4 py-3 hover:bg-ink/5">
                    <CarMap damage={job.corners.map((c) => c.damage)} paint={job.id} className="h-20 w-10" />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><Plate>{job.plate}</Plate><JobStatus job={job} /></span>
                      <span className="mt-1 block break-words"><strong className="font-bold">{job.car}</strong>, {job.customer}</span>
                      <span className="mt-2 block"><StageBar stage={job.stage} /></span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <MainAction><button type="button" className={`btn min-h-12 w-full text-base ${first ? "btn-outline" : "btn-primary"}`} onClick={() => setAdding(true)}><Plus aria-hidden className="size-5" />Check in a car</button></MainAction>
        </section>
      </div>
      {adding && <CheckIn jobs={jobs} close={() => setAdding(false)} showToast={showToast} />}
    </>
  );
}

function JobStatus({ job }: { job: Job }) {
  const work = approvedItems(job);
  const text =
    job.stage === "Check-In" ? "Needs an estimate"
    : job.stage === "Estimate Sent" ? (isAnswered(job) ? "Customer answered" : "With the customer")
    : job.stage === "In Bay" ? `${work.length} ${work.length === 1 ? "repair" : "repairs"} to do`
    : job.paid ? "Paid" : work.length ? `${inr(bill(work).total)} due` : "Nothing to pay";
  return <span className={`text-sm ${needsYou(job) ? "font-bold" : "text-quiet"}`}>{text}</span>;
}

function CheckIn({ jobs, close, showToast }: { jobs: Job[]; close: () => void; showToast: Toast }) {
  const [phoneError, setPhoneError] = useState("");

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name)).trim();
    const phone = indianMobile(text("phone"));
    if (!phone) return setPhoneError("Enter a 10-digit mobile number.");
    const id = Math.max(0, ...jobs.map((j) => j.id)) + 1;
    store.set([...jobs, {
      id, phone, plate: text("plate").toUpperCase(), car: text("car"), km: Number(text("km")), customer: text("customer"), stage: "Check-In",
      corners: CORNERS.map(() => ({ damage: "None", photo: "" })), items: [], token: "", paid: false, handedOver: "",
    }]);
    window.location.hash = `job/${id}`;
    showToast("Car checked in", () => { store.update((all) => all.filter((j) => j.id !== id)); window.location.hash = ""; });
  }

  return (
    <Modal title="Check in a car" onClose={close}>
      <form onSubmit={add} className="grid gap-4">
        <TextField name="plate" label="Number plate (use a made-up one)" max={15} />
        <TextField name="car" label="Car" max={40} placeholder="Maruti Swift" />
        <label className="label">Kilometres run<input className="field" name="km" type="number" inputMode="numeric" min="0" max="2000000" required /></label>
        <TextField name="customer" label="Customer (use a made-up name)" max={60} />
        <label className="label">
          WhatsApp number (use a made-up number)
          <input className="field" name="phone" type="tel" inputMode="tel" required maxLength={16} aria-invalid={!!phoneError} onChange={() => setPhoneError("")} />
          {phoneError && <span role="alert" className="mt-1 block font-medium text-late">{phoneError}</span>}
        </label>
        <button className="btn btn-primary">Check in</button>
      </form>
    </Modal>
  );
}

function TextField({ name, label, max, placeholder }: { name: string; label: string; max: number; placeholder?: string }) {
  return <label className="label">{label}<input className="field" name={name} required maxLength={max} placeholder={placeholder} pattern=".*\S.*" title="Please fill this in" /></label>;
}

type JobProps = { job: Job; config: Config; showToast: Toast };

function JobPage({ job, config, showToast }: JobProps) {
  const [paying, setPaying] = useState(false);
  const next = nextStage(job);
  const work = approvedItems(job);
  const { total } = bill(work);
  const checkingIn = job.stage === "Check-In";

  function move() {
    if (!next) return;
    const undo = save({ ...job, stage: next, handedOver: next === "Handed over" ? todayInIndia() : "" });
    showToast(next === "Handed over" ? `${job.car} handed over` : `${job.car} moved to ${next}`, undo);
  }

  return (
    <>
      <a href={job.stage === "Handed over" ? "#service" : "#"} className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />{job.stage === "Handed over" ? "Service due" : "All cars"}</a>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl leading-tight break-words lg:text-3xl">{job.car}</h1>
        <Plate>{job.plate}</Plate>
        <p className="text-quiet">{job.customer}, {job.km.toLocaleString("en-IN")} km</p>
      </div>
      <div className="mt-3"><StageBar stage={job.stage} names /></div>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-6 2xl:grid-cols-[1.2fr_1fr]">
        <div className={checkingIn ? "" : "max-lg:order-last"}><Corners job={job} showToast={showToast} /></div>
        <div className="grid gap-4">
          {job.stage === "Handed over" && <p className="card p-4">Handed over on {formatDate(job.handedOver)}. Next service by <strong className="font-bold">{formatDate(serviceDue(job))}</strong> or {(job.km + SERVICE_KM).toLocaleString("en-IN")} km.</p>}
          {checkingIn ? <EstimateBuilder job={job} showToast={showToast} /> : (
            <section aria-labelledby="work" className="card p-4">
              <h2 id="work" className="text-lg font-bold">{isAnswered(job) ? `${job.customer}'s answer` : "Estimate"}</h2>
              <ul className="my-3 grid gap-2">
                {job.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    {item.approved ? <Check aria-hidden className="mt-1 size-4 shrink-0 text-emerald-700" /> : <Clock aria-hidden className="mt-1 size-4 shrink-0 text-quiet" />}
                    <span className="min-w-0 flex-1 break-words">{item.name}<span className="block text-sm text-quiet">{item.approved === null ? "Waiting" : item.approved ? "Approved" : "Not now"}</span></span>
                    <span className={item.approved === false ? "text-quiet line-through" : "font-bold"}>{inr(item.price)}</span>
                  </li>
                ))}
              </ul>
              <BillTotal items={isAnswered(job) ? work : job.items} />
            </section>
          )}
          {job.stage === "Estimate Sent" && !isAnswered(job) && <ShareEstimate job={job} config={config} showToast={showToast} />}
          {job.stage === "Ready" && (
            <a
              className="btn btn-whatsapp" target="_blank" rel="noreferrer"
              href={whatsappLink(readyMessage(job, config.companyName, upiLink(config.upiId, config.companyName, total)), job.phone)} onClick={() => showToast("WhatsApp message ready")}
            >
              <MessageCircle aria-hidden className="size-4" />Tell {job.customer} the car is ready
            </a>
          )}
          {next && <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={move}>{next === "In Bay" ? "Move into the bay" : next === "Ready" ? "Mark car ready" : "Hand over the car"}</button></MainAction>}
          {job.stage === "Ready" && !next && (
            <>
              <p className="text-sm text-quiet">You can hand the car over once the bill is paid.</p>
              <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setPaying(true)}><IndianRupee aria-hidden className="size-4" />Collect {inr(total)} by UPI</button></MainAction>
            </>
          )}
        </div>
      </div>
      {paying && (
        <UpiModal
          name={job.customer} phone={job.phone} purpose={`${job.car} repairs`} amount={total} payee={config.companyName} upiId={config.upiId} close={() => setPaying(false)}
          paid={() => { setPaying(false); showToast(`${inr(total)} marked as paid`, save({ ...job, paid: true })); }}
        />
      )}
    </>
  );
}

/** Small enough to keep many photos in the browser. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

function Corners({ job, showToast }: Omit<JobProps, "config">) {
  const editable = job.stage === "Check-In";
  const change = (i: number, part: Partial<Corner>) => save({ ...job, corners: job.corners.map((c, n) => (n === i ? { ...c, ...part } : c)) });

  async function addPhoto(i: number, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      change(i, { photo: await shrink(file) });
    } catch {
      showToast("That file couldn't be opened as a photo.");
    }
  }

  return (
    <section aria-labelledby="corners" className="card p-4">
      <h2 id="corners" className="text-lg font-bold">Condition at check-in</h2>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <CarMap damage={job.corners.map((c) => c.damage)} paint={job.id} className="col-start-2 row-span-2 row-start-1 h-72 max-sm:h-40" />
        {job.corners.map((corner, i) => (
          <div key={i} className={`min-w-0 ${i % 2 ? "col-start-3" : "col-start-1"} ${i < 2 ? "row-start-1" : "row-start-2"}`}>
            {editable ? (
              <>
                <label className="label">
                  {CORNERS[i]}
                  <select className="field px-2" value={corner.damage} onChange={(e) => change(i, { damage: e.target.value as Damage })}>{DAMAGES.map((d) => <option key={d}>{d}</option>)}</select>
                </label>
                <label className="relative mt-2 grid aspect-4/3 cursor-pointer place-items-center overflow-hidden rounded-(--control-radius) border-2 border-dashed border-edge bg-ink/5 text-sm font-semibold hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                  <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={`${corner.photo ? "Replace" : "Take"} ${CORNERS[i].toLowerCase()} photo`} onChange={(e) => addPhoto(i, e)} />
                  {corner.photo ? <Photo corner={corner} name={CORNERS[i]} /> : <span className="grid justify-items-center gap-1"><Camera aria-hidden className="size-6" />Photo</span>}
                </label>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold">{CORNERS[i]}</p>
                <p className="text-sm text-quiet">{corner.damage === "None" ? "No damage" : corner.damage}</p>
                {corner.photo && <div className="relative mt-2 aspect-4/3 overflow-hidden rounded-(--control-radius)"><Photo corner={corner} name={CORNERS[i]} /></div>}
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Photo({ corner, name }: { corner: Corner; name: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- the photo is already small and never leaves this device
  return <img src={corner.photo} alt={`${name} of the car at check-in`} className="absolute inset-0 size-full object-cover" />;
}

function EstimateBuilder({ job, showToast }: Omit<JobProps, "config">) {
  const [sending, setSending] = useState(false);
  const full = job.items.length >= MAX_ITEMS;
  const add = (name: string, price: number) => save({ ...job, items: [...job.items, { name, price, approved: null }] });

  function addOwn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    add(String(form.get("name")).trim(), Number(form.get("price")));
    event.currentTarget.reset();
  }

  async function send() {
    setSending(true);
    let token = "";
    try {
      token = await shareEstimate(job);
    } catch {
      showToast("The link couldn't be made. You can still show the estimate on this device.");
    }
    save({ ...job, token, stage: "Estimate Sent" });
  }

  return (
    <section aria-labelledby="builder" className="card p-4">
      <h2 id="builder" className="text-lg font-bold">Estimate</h2>
      <fieldset disabled={sending}>
        <div className="mt-3 flex flex-wrap gap-2">
          {REPAIRS.filter(([name]) => !job.items.some((i) => i.name === name)).map(([name, price]) => (
            <button key={name} type="button" disabled={full} className="btn btn-outline px-3 text-left" onClick={() => add(name, price)}><Plus aria-hidden className="size-4 shrink-0" />{name}</button>
          ))}
        </div>
        <form onSubmit={addOwn} className="mt-4 grid grid-cols-[1fr_7rem] items-end gap-2">
          <TextField name="name" label="Other repair" max={60} />
          <label className="label">Price (₹)<input className="field" name="price" type="number" inputMode="numeric" min="1" max={MAX_PRICE} required /></label>
          <button disabled={full} className="btn btn-outline col-span-2">Add repair</button>
        </form>
        {full && <p className="mt-2 text-sm text-quiet">An estimate holds up to {MAX_ITEMS} repairs.</p>}
        {job.items.length > 0 && (
          <>
            <ul className="my-4 divide-y divide-line border-t border-line">
              {job.items.map((item, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 py-2 break-words">{item.name}</span><span className="font-bold">{inr(item.price)}</span>
                  <button type="button" aria-label={`Remove ${item.name}`} className="grid size-11 place-items-center rounded-(--control-radius) text-late hover:bg-late/10" onClick={() => showToast(`${item.name} removed`, save({ ...job, items: job.items.filter((_, n) => n !== i) }))}><Trash2 aria-hidden className="size-4" /></button>
                </li>
              ))}
            </ul>
            <BillTotal items={job.items} />
          </>
        )}
        <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" disabled={!job.items.length} onClick={send}><Send aria-hidden className="size-4" />{sending ? "Making the link…" : job.items.length ? `Send the ${inr(bill(job.items).total)} estimate` : "Add a repair to send"}</button></MainAction>
      </fieldset>
    </section>
  );
}

function ShareEstimate({ job, config, showToast }: JobProps) {
  if (!job.token)
    return (
      <section className="card p-4">
        <p>This estimate is on this device only. Open {job.customer}&apos;s page here to answer it.</p>
        <MainAction><a href={`#customer/${job.id}`} className="btn btn-primary min-h-12 w-full text-base">Open {job.customer}&apos;s page</a></MainAction>
      </section>
    );

  const link = `${window.location.origin}${window.location.pathname}#estimate/${job.token}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      showToast("Link copied");
    } catch {
      showToast("Copying is blocked here. Use the WhatsApp button instead.");
    }
  }

  return (
    <section aria-labelledby="share" className="card p-4">
      <h2 id="share" className="text-lg font-bold">Send it to {job.customer}</h2>
      <p className="mt-1 mb-3 text-sm text-quiet"><span className="max-lg:hidden">Scan this with another phone, or send the link. </span>The answer appears here within a few seconds.</p>
      <div className="max-lg:hidden"><QrCode text={link} label="QR code that opens the estimate" /></div>
      <MainAction><a className="btn btn-whatsapp min-h-12 w-full text-base" target="_blank" rel="noreferrer" href={whatsappLink(estimateMessage(job, config.companyName, link), job.phone)} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-5" />Send on WhatsApp</a></MainAction>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-outline" onClick={copy}><Copy aria-hidden className="size-4" />Copy link</button>
        <a className="btn btn-outline" target="_blank" rel="noreferrer" href={link}><ExternalLink aria-hidden className="size-4" />Open the page</a>
      </div>
    </section>
  );
}

const SERVICE_TONES = { Overdue: "bg-ink text-white", "Due soon": "bg-amber-100 text-amber-900", Later: "bg-slate-200 text-slate-800" };

function ServiceList({ jobs, garage }: { jobs: Job[]; garage: string }) {
  const today = todayInIndia();
  const cars = jobs.filter((j) => j.stage === "Handed over").toSorted((a, b) => a.handedOver.localeCompare(b.handedOver));
  const callNow = cars.filter((j) => serviceStatus(j, today) !== "Later").length;
  return (
    <div>
      <h1 className="text-2xl leading-tight lg:text-3xl">{callNow ? `${callNow} ${callNow === 1 ? "car needs" : "cars need"} a service reminder` : "No service reminders due"}</h1>
      <p className="mt-1 text-quiet">Six months or 5,000 km after each car was handed over.</p>
      {cars.length === 0 ? <div className="mt-4"><EmptyState text="Cars appear here after you hand them over." /></div> : (
        <ul className="mt-4 grid gap-3 xl:grid-cols-2 2xl:grid-cols-3">
          {cars.map((job) => {
            const status = serviceStatus(job, today);
            return (
              <li key={job.id} className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                <div className="min-w-0 flex-1 basis-60">
                  <h2 className="font-bold break-words"><a href={`#job/${job.id}`} className="-my-2.5 inline-block py-2.5 hover:underline">{job.car}</a> <span className={`pill ml-1 ${SERVICE_TONES[status]}`}>{status}</span></h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-quiet"><Plate>{job.plate}</Plate>{job.customer}</p>
                  <p className="mt-1 text-sm">By {formatDate(serviceDue(job))} or {(job.km + SERVICE_KM).toLocaleString("en-IN")} km</p>
                </div>
                {status !== "Later" && (
                  <a className="btn btn-whatsapp max-sm:w-full" target="_blank" rel="noreferrer" aria-label={`Send service reminder to ${job.customer}`} href={whatsappLink(serviceMessage(job, garage), job.phone)}><BellRing aria-hidden className="size-4" />Remind</a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
