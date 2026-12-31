"use client";

import { Camera, CircleCheck, Eraser, RotateCcw, Send, TriangleAlert } from "lucide-react";
import { useEffect, useEffectEvent, useState, type ChangeEvent, type PointerEvent } from "react";
import { createLocalStore, matches, parseAs } from "@/shared/localStore";
import { MAX_PHOTO, MAX_SIGNATURE } from "./config";
import { deliveredAt, sampleSlip, type Load, type Proof } from "./logic";
import { Notice, Route } from "./parts";
import { PROOF, readTrip, sendProof, type SharedTrip } from "./shared";

/** `fine` stays null until the driver says how the goods arrived. */
type Draft = { photo: string; fine: boolean | null; received: string; note: string; receiver: string; signature: string };

/** Proofs that haven't reached the office yet, by trip. They survive a closed page or a lost signal. */
const drafts = createLocalStore<Record<string, Draft | undefined>>(
  "fleet-pod-driver",
  parseAs((all) => typeof all === "object" && all !== null && Object.values(all).every((d) =>
    matches(d, { photo: PROOF.photo, fine: (v) => v === null || typeof v === "boolean", received: "string", note: "string", receiver: "string", signature: PROOF.signature }))),
  () => ({}),
);

const TRY_EVERY = 10000;

/** The page a driver opens from the link, on any phone. */
export function SharedDelivery({ token }: { token: string }) {
  const [trip, setTrip] = useState<SharedTrip | "loading" | "gone" | "offline">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    // A damaged link has no valid token, and the database would refuse it.
    const load = /^[0-9a-f-]{36}$/.test(token) ? readTrip(token) : Promise.resolve(null);
    load.then((found) => !left && setTrip(found ?? "gone"), () => !left && setTrip("offline"));
    return () => { left = true; };
  }, [token, attempt]);

  if (trip === "loading") return <p className="py-8 text-center">Opening the trip…</p>;
  if (trip === "gone") return <Notice title="This link has closed" text="Links stay open for 24 hours. Please ask the office for a new one." />;
  if (trip === "offline")
    return (
      <Notice title="The trip didn't load" text="Check your signal, then try again. Anything you already saved is still on this phone.">
        <button type="button" className="btn btn-primary mt-4" onClick={() => { setTrip("loading"); setAttempt(attempt + 1); }}>Try again</button>
      </Notice>
    );
  return (
    <Delivery
      load={trip} delivered={trip.delivered} draftKey={token}
      send={async (proof) => {
        await sendProof(token, proof);
        // An earlier try may have got through without this phone hearing back, so show what the office has.
        setTrip((await readTrip(token)) ?? "gone");
      }}
    />
  );
}

export function Delivery({ load, delivered, draftKey, send, children }: {
  load: Load;
  delivered: { at: string; receiver: string } | null;
  draftKey: string;
  send: (proof: Omit<Proof, "at">) => void | Promise<void>;
  /** Shown once the office has the proof. */
  children?: React.ReactNode;
}) {
  const saved = drafts.use();
  const draft = saved?.[draftKey];
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  const [photoError, setPhotoError] = useState("");

  const save = (value: Draft | undefined) => drafts.set({ ...saved, [draftKey]: value });

  async function submit() {
    if (!draft || missing(draft, load)) return;
    setState("sending");
    try {
      await send({
        photo: draft.photo, receiver: draft.receiver.trim(), signature: draft.signature,
        received: draft.fine ? load.packages : Number(draft.received), note: draft.fine ? "" : draft.note.trim(),
      });
      save(undefined);
      setState("ready");
    } catch {
      setState("failed");
    }
  }

  const resend = useEffectEvent(submit);
  useEffect(() => {
    if (state !== "failed") return;
    // A phone can say it is online before anything gets through, so keep trying as well.
    const again = () => { resend(); };
    const timer = setInterval(again, TRY_EVERY);
    window.addEventListener("online", again);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", again);
    };
  }, [state]);

  async function keepPhoto(source: string) {
    try {
      const photo = await shrink(source);
      setPhotoError("");
      save({ ...(draft ?? { fine: null, received: String(load.packages), note: "", receiver: "", signature: "" }), photo });
    } catch {
      setPhotoError("That file couldn't be opened as a photo. Please take it again.");
    }
  }

  function takePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    keepPhoto(url).finally(() => URL.revokeObjectURL(url));
  }

  if (delivered)
    return (
      <div className="mx-auto max-w-md">
        <div role="status" className="rounded-(--radius) bg-emerald-800 p-6 text-white">
          <CircleCheck aria-hidden className="size-14" />
          <h1 className="mt-3 text-4xl leading-none">The office has it</h1>
          <p className="mt-3 text-lg">LR {load.lr} was received by {delivered.receiver} on {deliveredAt(delivered)}.</p>
        </div>
        {children ?? <p className="mt-4 text-center text-quiet">You can close this page.</p>}
      </div>
    );

  const change = (part: Partial<Draft>) => draft && save({ ...draft, ...part });
  const todo = draft && missing(draft, load);
  return (
    <div className="mx-auto max-w-md">
      <h1 className="sr-only">Deliver LR {load.lr}</h1>
      <div className="card p-4">
        <Route load={load} done={false} className="text-xl" />
        <p className="mt-3 text-lg font-bold">{load.customer}</p>
        <p className="text-quiet">LR {load.lr}, {load.vehicle}</p>
        <p className="mt-1"><strong className="font-bold">{load.packages} packages</strong>, {load.goods}</p>
      </div>

      {!draft ? (
        <>
          <label className="mt-4 grid min-h-64 cursor-pointer place-items-center rounded-(--radius) bg-brand p-6 text-center text-on-brand transition active:translate-y-px has-focus-visible:outline-3 has-focus-visible:outline-offset-3">
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={takePhoto} />
            <span className="grid justify-items-center gap-3">
              <Camera aria-hidden className="size-20" strokeWidth={1.75} />
              <span className="text-3xl leading-tight font-extrabold">Take photo of signed slip</span>
              <span className="text-lg font-semibold">No slip? Photograph the goods.</span>
            </span>
          </label>
          <button type="button" className="btn btn-outline mt-3 min-h-13 w-full text-base" onClick={() => keepPhoto(sampleSlip(load))}>Use a sample slip instead</button>
          <p className="mt-3 text-sm text-quiet">This is a demo, so please don&apos;t photograph a real slip. The photo is kept online for up to 24 hours, and the office&apos;s device keeps its own copy.</p>
        </>
      ) : (
        <fieldset disabled={state === "sending"} className="mt-4 grid gap-5">
          <div className="relative overflow-hidden rounded-(--radius) bg-ink">
            {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small and only on this phone */}
            <img src={draft.photo} alt="Your photo of the slip" className="mx-auto max-h-80" />
            <label className="btn btn-outline absolute right-2 bottom-2 cursor-pointer has-focus-visible:outline-3">
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={takePhoto} />
              <RotateCcw aria-hidden className="size-4" />Retake
            </label>
          </div>

          <div role="group" aria-labelledby="arrived">
            <h2 id="arrived" className="text-xl font-bold">How did the goods arrive?</h2>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[true, false].map((fine) => (
                <button
                  key={String(fine)} type="button" aria-pressed={draft.fine === fine} onClick={() => change({ fine })}
                  className={`btn min-h-24 flex-col border-2 border-edge bg-surface text-lg leading-tight aria-pressed:text-white ${fine ? "aria-pressed:border-emerald-800 aria-pressed:bg-emerald-800" : "aria-pressed:border-late aria-pressed:bg-late"}`}
                >
                  {fine ? <CircleCheck aria-hidden className="size-6" /> : <TriangleAlert aria-hidden className="size-6" />}{fine ? "All fine" : "Short or damaged"}
                </button>
              ))}
            </div>
            {draft.fine === false && (
              <div className="card mt-2 grid gap-3 p-4">
                <label className="label text-base">Packages received, out of {load.packages}<input className="field min-h-13 text-xl" type="number" inputMode="numeric" min="0" max={load.packages} value={draft.received} onChange={(e) => change({ received: e.target.value })} /></label>
                <label className="label text-base">What is wrong?<textarea className="field py-2" rows={2} maxLength={200} value={draft.note} onChange={(e) => change({ note: e.target.value })} placeholder="Two cartons are wet" /></label>
              </div>
            )}
          </div>

          <label className="label text-base">Who received the goods? (use a made-up name)<input className="field min-h-13 text-lg" maxLength={60} autoComplete="off" value={draft.receiver} onChange={(e) => change({ receiver: e.target.value })} /></label>
          <SignaturePad path={draft.signature} onChange={(signature) => change({ signature })} />

          <div>
            {state === "failed" && (
              <p role="alert" className="mb-3 rounded-(--radius) border-2 border-late bg-surface p-3 font-semibold">
                Not sent yet. It is saved on this phone, and will go when the signal comes back if this page stays open.
              </p>
            )}
            <button type="button" className="btn btn-primary min-h-16 w-full text-xl font-extrabold" disabled={!!todo || state === "sending"} onClick={submit}>
              {!todo && <Send aria-hidden className="size-5" />}{state === "sending" ? "Sending…" : todo || (state === "failed" ? "Send again" : "Send to office")}
            </button>
          </div>
        </fieldset>
      )}
      {photoError && <p role="alert" className="mt-3 font-semibold text-late">{photoError}</p>}
    </div>
  );
}

/** What the driver still has to fill in, as the text of the button. */
function missing(draft: Draft, load: Load): string {
  if (draft.fine === null) return "Say how the goods arrived";
  if (!draft.fine) {
    const count = Number(draft.received);
    if (!draft.received || !Number.isInteger(count) || count < 0 || count > load.packages) return `Enter 0 to ${load.packages} packages`;
    if (count === load.packages && !draft.note.trim()) return "Say what is wrong";
  }
  return draft.receiver.trim() ? "" : "Enter the receiver's name";
}

function SignaturePad({ path, onChange }: { path: string; onChange: (path: string) => void }) {
  /** Null between strokes, so a stroke is saved once and not at every movement. */
  const [live, setLive] = useState<string | null>(null);

  const draw = (line: string) => { if (line.length <= MAX_SIGNATURE) setLive(line); };

  function point(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = (value: number, size: number, scale: number) => Math.round(Math.min(1, Math.max(0, value / size)) * scale);
    return `${at(event.clientX - box.left, box.width, 300)} ${at(event.clientY - box.top, box.height, 110)}`;
  }
  const finish = () => { if (live !== null) onChange(live); setLive(null); };

  return (
    <div>
      <div className="flex min-h-11 items-center justify-between">
        <h2 className="font-semibold">Receiver&apos;s signature (optional)</h2>
        {path && <button type="button" className="btn px-3" onClick={() => onChange("")}><Eraser aria-hidden className="size-4" />Clear</button>}
      </div>
      <svg
        role="img" aria-label={path ? "Signed" : "Sign here with a finger"} viewBox="0 0 300 110"
        className="w-full cursor-crosshair touch-none rounded-(--radius) border-2 border-edge bg-surface"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); draw(`${path}M${p}L${p}`); }}
        onPointerMove={(e) => { const next = `L${point(e)}`; if (live !== null && !live.endsWith(next)) draw(live + next); }}
        onPointerUp={finish} onPointerCancel={finish}
      >
        <path d="M20 86H280" className="stroke-edge" strokeDasharray="4 4" />
        <path d={live ?? path} className="fill-none stroke-ink stroke-3 [stroke-linecap:round] [stroke-linejoin:round]" />
      </svg>
    </div>
  );
}

/** Small enough to send on a weak signal, and still readable. */
async function shrink(source: string): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  for (const [size, quality] of [[1000, 0.7], [1000, 0.45], [800, 0.4], [600, 0.35]]) {
    const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL("image/jpeg", quality);
    if (photo.length <= MAX_PHOTO) return photo;
  }
  throw new Error("The photo stayed too large");
}
