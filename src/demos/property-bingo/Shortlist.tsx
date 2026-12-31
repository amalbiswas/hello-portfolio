"use client";

import { Check, ChevronLeft, ChevronRight, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
import { MainAction } from "@/shared/ui/AppShell";
import { ANSWERS } from "./config";
import type { Answer } from "./logic";
import { AnswerPill, Notice, SampleLabel } from "./parts";
import { readShortlist, sendAnswer, type Shared } from "./shared";

/** The page a customer opens from the link, on any phone. */
export function SharedShortlist({ token }: { token: string }) {
  const [list, setList] = useState<Shared | "loading" | "gone" | "offline">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let left = false;
    // A damaged link has no valid token, and the database would refuse it.
    const load = /^[0-9a-f-]{36}$/.test(token) ? readShortlist(token) : Promise.resolve(null);
    load.then((found) => !left && setList(found ?? "gone"), () => !left && setList("offline"));
    return () => { left = true; };
  }, [token, attempt]);

  if (list === "loading") return <p className="py-8 text-center">Opening your shortlist…</p>;
  if (list === "gone") return <Notice title="This link has closed" text="Links stay open for 24 hours. Please ask for a new one." />;
  if (list === "offline") return <Notice title="Your shortlist didn't load" text="Check your signal, then try again."><button type="button" className="btn btn-primary mt-4" onClick={() => { setList("loading"); setAttempt(attempt + 1); }}>Try again</button></Notice>;
  return (
    <ShortlistPage
      {...list}
      answer={async (id, answer) => {
        if (await sendAnswer(token, id, answer)) setList({ ...list, answers: { ...list.answers, [id]: answer } });
        else setList("gone");
      }}
    />
  );
}

/** One place at a time, then the answers together. */
export function ShortlistPage({ customer, places, answers, answer }: Shared & { answer: (id: number, answer: Answer) => void | Promise<void> }) {
  // Until they turn a page themselves, the first place without an answer is shown.
  const [turned, setTurned] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  const at = turned ?? places.findIndex((p) => !answers[p.id]);
  const turn = (to: number | null) => { setTurned(to); setAsking(false); setState("ready"); };

  if (at < 0)
    return (
      <div className="mx-auto max-w-lg">
        <h1 className="text-2xl leading-tight break-words lg:text-3xl">Thank you, {customer}</h1>
        <p className="mt-0.5 text-quiet">Your answers have been sent. Tap a place to change one.</p>
        <ul className="mt-4 divide-y divide-line border-y border-line bg-surface max-lg:-mx-4 lg:overflow-hidden lg:rounded-(--radius) lg:border">
          {places.map((p, i) => (
            <li key={p.id}><button type="button" onClick={() => turn(i)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-brand/5">
              {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small */}
              <img src={p.photo} alt="" className="h-14 w-20 shrink-0 rounded-md object-cover" />
              <span className="min-w-0 flex-1"><strong className="block leading-tight font-bold break-words">{p.title}</strong><span className="text-sm text-quiet">{p.price}</span></span>
              <AnswerPill answer={answers[p.id]} />
            </button></li>
          ))}
        </ul>
      </div>
    );

  const place = places[at];
  const said = answers[place.id];
  async function say(choice: Answer) {
    setState("sending");
    try {
      await answer(place.id, choice);
      turn(null);
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 text-xl leading-tight break-words lg:text-2xl">{places.length === 1 ? "A place" : `${places.length} places`} chosen for {customer}</h1>
        {places.length > 1 && (
          <div className="-mr-2 flex shrink-0 items-center">
            <button type="button" aria-label="Place before" disabled={at === 0} onClick={() => turn(at - 1)} className="grid size-11 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30"><ChevronLeft aria-hidden className="size-5" /></button>
            <p className="text-sm font-semibold">{at + 1} of {places.length}</p>
            <button type="button" aria-label="Next place" disabled={at === places.length - 1} onClick={() => turn(at + 1)} className="grid size-11 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30"><ChevronRight aria-hidden className="size-5" /></button>
          </div>
        )}
      </div>
      <article aria-label={place.title} className="mt-2 lg:grid lg:grid-cols-[3fr_2fr] lg:gap-8">
        <div className="relative max-lg:-mx-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small */}
          <img src={place.photo} alt={`Picture of ${place.title}`} className="aspect-3/2 w-full object-cover lg:rounded-(--radius)" />
          <SampleLabel photo={place.photo} />
        </div>
        <div className="mt-3 lg:mt-0">
          <h2 className="title text-2xl leading-tight break-words">{place.title}</h2>
          <p className="display text-xl">{place.price}</p>
          <p className="mt-1">{place.area}. {place.details}</p>
          <p className="mt-2 flex gap-2 text-quiet">{place.misses ? `Different from what you asked: ${place.misses}` : <><Check aria-hidden className="size-5 shrink-0 text-brand" />Fits everything you asked for</>}</p>
          {said && <p className="mt-2 text-sm">You said: <AnswerPill answer={said} /></p>}
          <p role="status" className={state === "failed" ? "mt-2 font-semibold text-late" : "sr-only"}>{state === "failed" ? "Not sent. Check your signal and tap again." : state === "sending" ? "Sending…" : ""}</p>
          <MainAction>
            <fieldset disabled={state === "sending"} className="grid grid-cols-2 gap-2">
              <legend className={asking ? "pb-2 font-semibold" : "sr-only"}>{asking ? "Why not?" : `What do you think of ${place.title}?`}</legend>
              {asking ? ANSWERS.slice(1).map((a) => <button key={a} type="button" onClick={() => say(a)} className="btn btn-outline min-h-12 px-2">{a}</button>) : (
                <>
                  <button type="button" onClick={() => setAsking(true)} className="btn btn-outline min-h-12 px-2 text-base"><ThumbsDown aria-hidden className="size-5" />Not for me</button>
                  <button type="button" onClick={() => say("Liked")} className="btn btn-primary min-h-12 px-2 text-base"><ThumbsUp aria-hidden className="size-5" />I like it</button>
                </>
              )}
            </fieldset>
          </MainAction>
        </div>
      </article>
    </div>
  );
}
