"use client";

import { ArrowLeft, BellRing, Brush, CalendarClock, Camera, Check, CircleDot, Clock, Copy, Eraser, ExternalLink, IndianRupee, MessageCircle, Plus, Send, Trash2, Wrench, Zap } from "lucide-react";
import { Overpass } from "next/font/google";
import { useEffect, useEffectEvent, useState, type ChangeEvent, type FormEvent } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, put, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { QrCode, UpiModal } from "@/shared/ui/UpiModal";
import { upiLink } from "@/shared/upi";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { BAYS, CORNERS, DAMAGES, defaultConfig, MAX_ITEMS, MAX_PRICE, REPAIRS, SERVICE_KM } from "./config";
import { EstimateAnswer, Notice, SharedEstimate } from "./Customer";
import {
  answer, approvedItems, bill, estimateMessage, freeBay, isAnswered, nextStage, readyMessage, sampleJobs, serviceDue, serviceMessage, serviceStatus, STAGES,
  type Corner, type Job,
} from "./logic";
import { BillTotal, CarMap, HUES, Plate, StageBar } from "./parts";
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
    id: "number", bay: "number", plate: "string", car: "string", km: "number", customer: "string", phone: "string", token: "string", paid: "boolean",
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
      name="RepairNudge"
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

/** The workshop floor: a panel for every bay, with its number painted on it. */
function Floor({ jobs, showToast }: { jobs: Job[]; showToast: Toast }) {
  const [adding, setAdding] = useState(false);
  const here = jobs.filter((j) => j.bay);
  const waiting = here.filter((j) => j.stage === "Estimate Sent" && !isAnswered(j)).length;
  return (
    <>
      <h1 className="rounded-(--radius) border border-brand bg-brand/10 px-4 py-3 text-center text-base leading-snug text-brand lg:text-xl">{here.length} of {BAYS} bays occupied. {waiting === 1 ? "1 estimate" : `${waiting} estimates`} with customers</h1>
      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:gap-5 2xl:grid-cols-3">
        {Array.from({ length: BAYS }, (_, i) => i + 1).map((bay) => {
          const job = here.find((j) => j.bay === bay);
          const number = <span className="grid w-20 shrink-0 content-center border-r border-line text-center leading-none text-quiet lg:w-28">Bay<strong className={`display mt-1 text-4xl lg:text-6xl ${job ? "text-brand" : "text-edge"}`}>{bay}</strong></span>;
          return (
            <li key={bay}>
              {job ? (
                <a href={`#job/${job.id}`} className="card flex min-h-28 py-3 hover:border-brand lg:min-h-40">
                  {number}
                  <span className="grid min-w-0 flex-1 content-center justify-items-start gap-1 px-4">
                    <strong className="text-lg leading-tight font-bold break-words lg:text-xl">{job.car}</strong>
                    <span className="text-quiet">{job.plate}, {job.customer}</span>
                    <JobStatus job={job} />
                  </span>
                  <CarMap damage={job.corners.map((c) => c.damage)} className="mr-4 h-24 shrink-0 self-center max-sm:hidden lg:h-32" />
                </a>
              ) : (
                <button type="button" aria-label={`Check in a car at bay ${bay}`} className="flex min-h-20 w-full rounded-(--radius) border border-dashed border-edge py-3 text-left text-quiet hover:border-brand hover:text-ink lg:min-h-40" onClick={() => setAdding(true)}>{number}<span className="flex items-center gap-2 px-4"><Plus aria-hidden className="size-5" />Free</span></button>
              )}
            </li>
          );
        })}
      </ul>
      <MainAction><button type="button" disabled={!freeBay(jobs)} className="btn btn-primary min-h-12 w-full text-base lg:mx-auto lg:mt-6 lg:flex lg:w-96" onClick={() => setAdding(true)}><Plus aria-hidden className="size-5" />{freeBay(jobs) ? "Check in a car" : "Every bay has a car"}</button></MainAction>
      {adding && <CheckIn jobs={jobs} close={() => setAdding(false)} showToast={showToast} />}
    </>
  );
}

function JobStatus({ job }: { job: Job }) {
  const work = approvedItems(job);
  const [text, tone] =
    job.stage === "Check-In" ? ["Needs an estimate", "text-late"]
    : job.stage === "Estimate Sent" ? (isAnswered(job) ? ["Customer answered", "text-late"] : ["Estimate with the customer", "text-warn"])
    : job.stage === "In Bay" ? [`In progress, ${work.length} ${work.length === 1 ? "repair" : "repairs"}`, "text-[#8ec9ff]"]
    : job.paid ? ["Ready and paid", "text-good"] : work.length ? [`Ready, ${inr(bill(work).total)} due`, "text-good"] : ["Ready, nothing to pay", "text-good"];
  return <span className={`chip ${tone}`}>{text}</span>;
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
      id, bay: freeBay(jobs), phone, plate: text("plate").toUpperCase(), car: text("car"), km: Number(text("km")), customer: text("customer"), stage: "Check-In",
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
    const undo = save({ ...job, stage: next, bay: next === "Handed over" ? 0 : job.bay, handedOver: next === "Handed over" ? todayInIndia() : "" });
    showToast(next === "Handed over" ? `${job.car} handed over` : `${job.car} moved to ${next}`, undo);
  }

  return (
    <>
      <a href={job.stage === "Handed over" ? "#service" : "#"} className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />{job.stage === "Handed over" ? "Service due" : "All cars"}</a>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl leading-tight break-words lg:text-3xl">{job.car}</h1>
        <Plate>{job.plate}</Plate>
        <p className="text-quiet">{job.bay ? `Bay ${job.bay}. ` : ""}{job.customer}, {job.km.toLocaleString("en-IN")} km</p>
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
                    {item.approved ? <Check aria-hidden className="mt-1 size-4 shrink-0 text-good" /> : <Clock aria-hidden className="mt-1 size-4 shrink-0 text-quiet" />}
                    <span className="min-w-0 flex-1 break-words">{item.name}<span className="block text-sm text-quiet">{item.approved === null ? "Waiting" : item.approved ? "Approved" : "Declined"}</span></span>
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

/** Where each corner's label sits over the drawing. */
const PLACES = ["top-3 left-3", "top-3 right-3", "bottom-3 left-3", "bottom-3 right-3"];
const TOOLS = [["Scratch", Brush], ["Dent", CircleDot], ["Crack", Zap], ["None", Eraser]] as const;

/** Pick a corner on the drawing, then press a tool to mark it. */
function Corners({ job, showToast }: Omit<JobProps, "config">) {
  const [at, setAt] = useState(0);
  const editable = job.stage === "Check-In";
  const marked = job.corners.filter((c) => c.damage !== "None").length;
  const change = (part: Partial<Corner>) => save({ ...job, corners: job.corners.map((c, n) => (n === at ? { ...c, ...part } : c)) });

  async function addPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      change({ photo: await shrink(file) });
    } catch {
      showToast("That file couldn't be opened as a photo.");
    }
  }

  return (
    <section aria-labelledby="corners" className="overflow-hidden rounded-(--radius) border border-line">
      <h2 id="corners" className="border-b border-line bg-surface px-4 py-3 text-lg font-bold">Condition at check-in</h2>
      <div className="board relative">
        <CarMap sides damage={job.corners.map((c) => c.damage)} className="mx-auto h-88 w-full lg:h-[30rem]" />
        {job.corners.map(({ damage, photo }, i) => {
          const label = <><strong className="block font-bold">{damage === "None" ? "No damage" : damage}</strong>{CORNERS[i]}{photo && <Camera aria-label="Has a photo" className="ml-1 inline size-4" />}</>;
          const look = `absolute ${PLACES[i]} min-h-11 rounded-(--control-radius) border-2 px-2.5 py-1 text-left text-sm leading-tight ${damage === "None" ? "border-edge bg-surface" : "border-transparent text-[#1a1f24]"}`;
          const style = damage === "None" ? undefined : { background: HUES[damage] };
          return editable ? <button key={i} type="button" aria-pressed={at === i} className={`${look} aria-pressed:outline-3 aria-pressed:outline-offset-2 aria-pressed:outline-brand`} style={style} onClick={() => setAt(i)}>{label}</button> : <p key={i} className={look} style={style}>{label}</p>;
        })}
      </div>
      {editable && (
        <div className="border-t border-line bg-surface p-3">
          <p className="mb-2 text-sm text-quiet">Mark the <strong className="text-ink">{CORNERS[at].toLowerCase()}</strong>, or pick another corner.</p>
          <div className="grid grid-cols-5 gap-2 text-sm font-semibold">
            {TOOLS.map(([name, Icon]) => <button key={name} type="button" aria-pressed={job.corners[at].damage === name} className="grid min-h-16 place-items-center content-center gap-1 rounded-(--control-radius) border border-edge hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand/15" onClick={() => change({ damage: name })}><Icon aria-hidden className="size-5" />{name === "None" ? "Clear" : name}</button>)}
            <label className="grid min-h-16 cursor-pointer place-items-center content-center gap-1 rounded-(--control-radius) border border-edge hover:border-brand has-focus-visible:outline-3">
              <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={`${job.corners[at].photo ? "Replace" : "Take"} ${CORNERS[at].toLowerCase()} photo`} onChange={addPhoto} /><Camera aria-hidden className="size-5" />Photo
            </label>
          </div>
        </div>
      )}
      {job.corners.some((c) => c.photo) && <div className="grid grid-cols-2 gap-2 border-t border-line p-3">{job.corners.map((c, i) => c.photo && <div key={i} className="relative aspect-4/3 overflow-hidden rounded-(--control-radius)"><Photo corner={c} name={CORNERS[i]} /></div>)}</div>}
      <p className="border-t border-brand bg-brand/10 px-4 py-2.5 text-center font-semibold text-brand">{marked === 1 ? "1 corner" : `${marked} corners`} marked{job.items.length > 0 && `. Estimate ${inr(bill(job.items).total)}`}</p>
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

const SERVICE_TONES = { Overdue: "text-late", "Due soon": "text-warn", Later: "text-quiet" };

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
                  <h2 className="font-bold break-words"><a href={`#job/${job.id}`} className="-my-2.5 inline-block py-2.5 hover:underline">{job.car}</a> <span className={`chip ml-1 ${SERVICE_TONES[status]}`}>{status}</span></h2>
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
