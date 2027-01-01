"use client";

import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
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

const cardId = (id: number) => `place-${id}`;
const showCard = (id: number) => document.getElementById(cardId(id))?.scrollIntoView({ inline: "center", block: "nearest" });

/** Cards to swipe through, then the answers together. */
export function ShortlistPage({ customer, places, answers, answer }: Shared & { answer: (id: number, answer: Answer) => void | Promise<void> }) {
  // The place being looked at again after everything was answered.
  const [again, setAgain] = useState<number | null>(null);
  useEffect(() => { if (again !== null) showCard(again); }, [again]);

  if (again === null && places.every((p) => answers[p.id]))
    return (
      <div className="mx-auto max-w-lg">
        <h1 className="text-2xl leading-tight break-words lg:text-3xl">Thank you, {customer}</h1>
        <p className="mt-0.5 text-quiet">Your answers have been sent. Tap a place to change one.</p>
        <ul className="mt-4 grid gap-3">
          {places.map((p) => (
            <li key={p.id}><button type="button" onClick={() => setAgain(p.id)} className="card flex w-full items-center gap-3 overflow-hidden pr-4 text-left hover:border-ink">
              {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small */}
              <img src={p.photo} alt="" className="h-20 w-26 shrink-0 object-cover" />
              <span className="min-w-0 flex-1 py-2"><strong className="block leading-tight font-bold break-words">{p.title}</strong><span className="text-sm text-quiet">{p.price}</span></span>
              <AnswerPill answer={answers[p.id]} />
            </button></li>
          ))}
        </ul>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl leading-tight break-words lg:text-3xl">{places.length === 1 ? "A place" : `${places.length} places`} chosen for {customer}</h1>
      <p className="mt-0.5 text-quiet">{places.length > 1 ? "Swipe to see each one and say what you think." : "Say what you think of it."}</p>
      <ul className="relative -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 lg:grid lg:grid-cols-3 lg:gap-6">
        {places.map((place, i) => (
          <PlaceCard key={place.id} place={place} said={answers[place.id]} only={places.length === 1} say={async (choice) => {
            await answer(place.id, choice);
            setAgain(null);
            const next = [...places.slice(i + 1), ...places.slice(0, i)].find((p) => !answers[p.id]);
            if (next) showCard(next.id);
          }} />
        ))}
      </ul>
    </div>
  );
}

function PlaceCard({ place, said, only, say }: { place: Shared["places"][number]; said?: Answer; only: boolean; say: (answer: Answer) => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  async function send(choice: Answer) {
    setState("sending");
    try {
      await say(choice);
      setState("ready");
      setAsking(false);
    } catch {
      setState("failed");
    }
  }
  return (
    <li id={cardId(place.id)} className={`card flex shrink-0 snap-center flex-col overflow-hidden shadow-md lg:w-auto ${only ? "w-full" : "w-[88%] sm:w-96"}`}>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small */}
        <img src={place.photo} alt={`Picture of ${place.title}`} className="aspect-3/2 w-full object-cover" />
        <SampleLabel photo={place.photo} />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="title text-xl leading-tight break-words">{place.title}</h2>
        <p className="text-lg font-bold">{place.price}</p>
        <p className="text-quiet">{place.area}. {place.details}</p>
        <p className={`mt-3 rounded-(--control-radius) px-3 py-2 ${place.misses ? "bg-ink/5" : "bg-brand/10 font-semibold text-good"}`}>{place.misses ? `Different from what you asked: ${place.misses}` : "Fits everything you asked for"}</p>
        {said && <p className="mt-2 text-sm">You said: <AnswerPill answer={said} /></p>}
        <p role="status" className={state === "failed" ? "mt-2 font-semibold text-late" : "sr-only"}>{state === "failed" ? "Not sent. Check your signal and tap again." : state === "sending" ? "Sending…" : ""}</p>
        <fieldset disabled={state === "sending"} className="mt-auto grid gap-2 pt-4">
          <legend className="sr-only">What do you think of {place.title}?</legend>
          {asking ? (
            <>
              <p className="font-semibold">Why not?</p>
              <div className="grid grid-cols-2 gap-2">{ANSWERS.slice(1).map((a) => <button key={a} type="button" onClick={() => send(a)} className="btn btn-outline min-h-12 px-2">{a}</button>)}</div>
              <button type="button" className="btn text-quiet" onClick={() => setAsking(false)}>Back</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => send("Liked")} className="btn btn-primary min-h-13 text-base"><ThumbsUp aria-hidden className="size-5" />I&apos;m interested</button>
              <button type="button" onClick={() => setAsking(true)} className="btn btn-outline min-h-13 text-base text-late"><ThumbsDown aria-hidden className="size-5" />Skip this one</button>
            </>
          )}
        </fieldset>
      </div>
    </li>
  );
}
