"use client";

import { ArrowLeft, BellRing, Camera, Check, Clock, Copy, ExternalLink, IndianRupee, MessageCircle, Plus, Send, Trash2 } from "lucide-react";
import { Overpass } from "next/font/google";
import { useEffect, useEffectEvent, useState, type ChangeEvent, type FormEvent } from "react";
import { formatDate, inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { DemoShell, EmptyState, Modal, Segmented, useToast } from "@/shared/ui/kit";
import { QrCode, UpiModal } from "@/shared/ui/UpiModal";
import { upiLink } from "@/shared/upi";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { CORNERS, DAMAGES, defaultConfig, MAX_ITEMS, MAX_PRICE, REPAIRS, SERVICE_KM } from "./config";
import { EstimateAnswer, Notice, SharedEstimate } from "./Customer";
import {
  answer, approvedItems, bill, estimateMessage, isAnswered, nextStage, readyMessage, sampleJobs, serviceDue, serviceMessage, serviceStatus, STAGES,
  type Corner, type Damage, type Job,
} from "./logic";
import { BillTotal, CarMap, Plate } from "./parts";
import { readEstimates, shareEstimate, type Estimate } from "./shared";
import "./theme.css";

const overpass = Overpass({ subsets: ["latin"], variable: "--font-overpass" });

type Config = typeof defaultConfig;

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

const CHECK_EVERY = 4000;

export default function GarageDesk({ config = defaultConfig }: { config?: Config }) {
  const jobs = store.use();
  const [view, id] = useHash().slice(1).split("/");
  const [tab, setTab] = useState<"floor" | "service">("floor");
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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, id]);

  if (!jobs) return <p className="p-8">Opening the garage…</p>;

  const job = jobs.find((j) => String(j.id) === id);
  const update = (changed: Job) => store.set(jobs.map((j) => (j.id === changed.id ? changed : j)));

  let screen;
  if (view === "estimate") screen = <SharedEstimate key={id} token={id ?? ""} garage={config.companyName} />;
  else if (view === "customer" && job?.items.length)
    screen = (
      <>
        <a href={`#job/${job.id}`} className="btn btn-outline mb-4"><ArrowLeft aria-hidden className="size-4" />Back to the garage&apos;s view</a>
        <EstimateAnswer
          key={job.id} car={job.car} plate={job.plate} damage={job.corners.map((c) => c.damage)} items={job.items}
          approved={isAnswered(job) ? job.items.map((i) => !!i.approved) : null} garage={config.companyName} send={(approved) => update(answer(job, approved))}
        />
      </>
    );
  else if (view === "job" && job) screen = <JobPage key={job.id} job={job} config={config} update={update} showToast={showToast} />;
  else if (view)
    screen = <Notice title="This car isn't in the demo" text="It may have been cleared when the sample data was loaded again."><a href="#" className="btn btn-primary mt-4">Back to the garage</a></Notice>;
  else if (tab === "service") screen = <ServiceList jobs={jobs} garage={config.companyName} />;
  else screen = <Floor jobs={jobs} />;

  const forCustomer = view === "estimate";
  return (
    <DemoShell
      brand={config}
      trade="garage-desk"
      fonts={overpass.variable}
      tagline={forCustomer ? "Repair estimate" : "Job cards and repair approvals"}
      onSample={forCustomer ? undefined : () => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
      controls={!view && <Segmented label="Section" onDark value={tab} onChange={setTab} options={[{ value: "floor", label: "Workshop" }, { value: "service", label: "Service due" }]} />}
    >
      {screen}
      {toast}
    </DemoShell>
  );
}

function Floor({ jobs }: { jobs: Job[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="floor">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl leading-tight tracking-tight lg:text-4xl">Cars in the workshop</h1>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}><Plus aria-hidden className="size-4" />Check in a car</button>
      </div>
      <div className="mt-6 grid items-start gap-x-6 gap-y-8 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.slice(0, 4).map((stage) => {
          const cars = jobs.filter((j) => j.stage === stage);
          return (
            <section key={stage} aria-labelledby={stage}>
              <h2 id={stage} className="flex justify-between text-xl font-extrabold">{stage}<span>{cars.length}</span></h2>
              {cars.length === 0 && <p className="mt-3 border-3 border-dashed border-white/50 p-6 text-center">This bay is empty.</p>}
              <ul className="mt-3 grid gap-x-4 gap-y-5 max-xl:grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]">
                {cars.map((job) => (
                  <li key={job.id}>
                    <a href={`#job/${job.id}`} className="bay flex items-center gap-4 px-4 pt-4 pb-2">
                      <CarMap damage={job.corners.map((c) => c.damage)} paint={job.id} className="drive-in h-36 shrink-0 2xl:h-40" />
                      <span className="min-w-0">
                        <strong className="block text-lg leading-tight font-extrabold break-words">{job.car}</strong>
                        <span className="mt-1 block"><Plate>{job.plate}</Plate></span>
                        <span className="mt-1.5 block text-sm">{job.customer}</span>
                        <JobPill job={job} />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {adding && <CheckIn jobs={jobs} close={() => setAdding(false)} />}
    </div>
  );
}

function JobPill({ job }: { job: Job }) {
  const [text, tone] =
    job.stage === "Check-In" ? ["Needs an estimate", "bg-slate-200 text-slate-800"]
    : job.stage === "Estimate Sent" ? (isAnswered(job) ? ["Customer answered", "bg-emerald-100 text-emerald-900"] : ["Waiting for customer", "bg-amber-100 text-amber-900"])
    : job.stage === "In Bay" ? [`${approvedItems(job).length} to repair`, "bg-sky-100 text-sky-900"]
    : job.paid || !approvedItems(job).length ? [job.paid ? "Paid" : "Nothing to pay", "bg-emerald-100 text-emerald-900"]
    : [`${inr(bill(approvedItems(job)).total)} due`, "bg-rose-100 text-rose-800"];
  return <span className={`pill mt-2 ${tone}`}>{text}</span>;
}

function CheckIn({ jobs, close }: { jobs: Job[]; close: () => void }) {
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

type JobProps = { job: Job; config: Config; update: (job: Job) => void; showToast: (text: string) => void };

function JobPage({ job, config, update, showToast }: JobProps) {
  const [paying, setPaying] = useState(false);
  const step = STAGES.indexOf(job.stage);
  const next = nextStage(job);
  const work = approvedItems(job);
  const { total } = bill(work);

  function move() {
    if (!next) return;
    update({ ...job, stage: next, handedOver: next === "Handed over" ? todayInIndia() : "" });
    showToast(`${job.car} moved to ${next}`);
  }

  return (
    <>
      <a href="#" className="btn -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />All cars</a>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl leading-tight tracking-tight break-words">{job.car}</h1>
        <Plate>{job.plate}</Plate>
        <p className="text-quiet">{job.customer}, {job.km.toLocaleString("en-IN")} km</p>
      </div>
      <ol className="mt-4 grid grid-cols-4 gap-1.5">
        {STAGES.slice(0, 4).map((stage, i) => (
          <li key={stage} aria-current={i === step ? "step" : undefined} className={`border-t-6 pt-1.5 text-sm ${i <= step ? "border-brand font-bold" : "border-edge text-quiet"}`}>{stage}</li>
        ))}
      </ol>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2 2xl:grid-cols-[1.2fr_1fr]">
        <Corners job={job} update={update} showToast={showToast} />
        <div className="grid gap-6">
          {job.stage === "Check-In" ? <EstimateBuilder job={job} update={update} showToast={showToast} /> : (
            <section aria-labelledby="work" className="card p-4">
              <h2 id="work" className="text-lg font-bold">{isAnswered(job) ? "Customer's answer" : "Estimate"}</h2>
              <ul className="my-3 grid gap-2">
                {job.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    {item.approved ? <Check aria-hidden className="mt-1 size-4 shrink-0 text-emerald-700" /> : <Clock aria-hidden className="mt-1 size-4 shrink-0 text-quiet" />}
                    <span className="min-w-0 flex-1 break-words">{item.name}<span className="block text-sm text-quiet">{item.approved === null ? "Waiting" : item.approved ? "Approved" : "Deferred"}</span></span>
                    <span className={item.approved === false ? "text-quiet line-through" : "font-bold"}>{inr(item.price)}</span>
                  </li>
                ))}
              </ul>
              <BillTotal items={isAnswered(job) ? work : job.items} />
            </section>
          )}
          {job.stage === "Estimate Sent" && !isAnswered(job) && <ShareEstimate job={job} config={config} showToast={showToast} />}
          {job.stage === "Ready" && (
            <div className="grid gap-2">
              <a
                className="btn btn-whatsapp" target="_blank" rel="noreferrer"
                href={whatsappLink(readyMessage(job, config.companyName, upiLink(config.upiId, config.companyName, total)), job.phone)} onClick={() => showToast("WhatsApp message ready")}
              >
                <MessageCircle aria-hidden className="size-4" />Tell customer the car is ready
              </a>
              {total > 0 && !job.paid && <button type="button" className="btn btn-outline" onClick={() => setPaying(true)}><IndianRupee aria-hidden className="size-4" />Collect {inr(total)} by UPI</button>}
              {!next && <p className="text-sm text-quiet">You can hand the car over once the bill is paid.</p>}
            </div>
          )}
          {next && <button type="button" className="btn btn-primary min-h-12 text-base" onClick={move}>{next === "In Bay" ? "Move into the bay" : next === "Ready" ? "Mark car ready" : "Hand over the car"}</button>}
          {job.stage === "Handed over" && <p className="card p-4">Handed over on {formatDate(job.handedOver)}. Next service by <strong className="font-bold">{formatDate(serviceDue(job))}</strong> or {(job.km + SERVICE_KM).toLocaleString("en-IN")} km.</p>}
        </div>
      </div>
      {paying && (
        <UpiModal
          name={job.customer} phone={job.phone} purpose={`${job.car} repairs`} amount={total} payee={config.companyName} upiId={config.upiId} close={() => setPaying(false)}
          paid={() => { update({ ...job, paid: true }); setPaying(false); showToast(`${inr(total)} marked as paid`); }}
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

function Corners({ job, update, showToast }: Omit<JobProps, "config">) {
  const editable = job.stage === "Check-In";
  const change = (i: number, part: Partial<Corner>) => update({ ...job, corners: job.corners.map((c, n) => (n === i ? { ...c, ...part } : c)) });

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

function EstimateBuilder({ job, update, showToast }: Omit<JobProps, "config">) {
  const [sending, setSending] = useState(false);
  const full = job.items.length >= MAX_ITEMS;
  const add = (name: string, price: number) => update({ ...job, items: [...job.items, { name, price, approved: null }] });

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
    update({ ...job, token, stage: "Estimate Sent" });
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
                  <button type="button" aria-label={`Remove ${item.name}`} className="grid size-11 place-items-center rounded-(--control-radius) text-late hover:bg-late/10" onClick={() => update({ ...job, items: job.items.filter((_, n) => n !== i) })}><Trash2 aria-hidden className="size-4" /></button>
                </li>
              ))}
            </ul>
            <BillTotal items={job.items} />
            <button type="button" className="btn btn-primary mt-4 min-h-12 w-full text-base" onClick={send}><Send aria-hidden className="size-4" />{sending ? "Making the link…" : "Create the customer's link"}</button>
          </>
        )}
      </fieldset>
    </section>
  );
}

function ShareEstimate({ job, config, showToast }: Omit<JobProps, "update">) {
  if (!job.token)
    return (
      <section className="card p-4">
        <p className="mb-3">This estimate is on this device only. Open the customer&apos;s view here to approve it.</p>
        <a href={`#customer/${job.id}`} className="btn btn-primary w-full">Open customer&apos;s view</a>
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
      <h2 id="share" className="text-lg font-bold">Send it to the customer</h2>
      <p className="mt-1 mb-3 text-sm text-quiet">Scan this with another phone, or send the link. The answer appears here within a few seconds.</p>
      <QrCode text={link} label="QR code that opens the estimate" />
      <div className="mt-4 grid gap-2">
        <a className="btn btn-whatsapp" target="_blank" rel="noreferrer" href={whatsappLink(estimateMessage(job, config.companyName, link), job.phone)} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />Send on WhatsApp</a>
        <button type="button" className="btn btn-outline" onClick={copy}><Copy aria-hidden className="size-4" />Copy link</button>
        <a className="btn btn-outline" target="_blank" rel="noreferrer" href={link}><ExternalLink aria-hidden className="size-4" />Open customer&apos;s page</a>
      </div>
    </section>
  );
}

const SERVICE_TONES = { Overdue: "bg-rose-100 text-rose-800", "Due soon": "bg-amber-100 text-amber-900", Later: "bg-slate-200 text-slate-800" };

function ServiceList({ jobs, garage }: { jobs: Job[]; garage: string }) {
  const today = todayInIndia();
  const cars = jobs.filter((j) => j.stage === "Handed over").toSorted((a, b) => a.handedOver.localeCompare(b.handedOver));
  return (
    <div>
      <h1 className="text-3xl leading-tight tracking-tight lg:text-4xl">Next service</h1>
      <p className="mt-1 text-quiet">Six months or 5,000 km after each car was handed over.</p>
      {cars.length === 0 ? <div className="mt-4"><EmptyState text="Cars appear here after you hand them over." /></div> : (
        <ul className="mt-4 grid gap-3 xl:grid-cols-2 2xl:grid-cols-3">
          {cars.map((job) => {
            const status = serviceStatus(job, today);
            return (
              <li key={job.id} className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                <div className="min-w-0 flex-1 basis-60">
                  <h2 className="font-bold break-words">{job.car} <span className={`pill ml-1 ${SERVICE_TONES[status]}`}>{status}</span></h2>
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
