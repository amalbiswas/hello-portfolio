"use client";

import { MapPin, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
import { ANSWERS } from "./config";
import type { Answer, SharedPlace } from "./logic";
import { Notice } from "./parts";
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

export function ShortlistPage({ customer, places, answers, answer }: Shared & { answer: (id: number, answer: Answer) => void | Promise<void> }) {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl leading-tight break-words">Hello {customer}</h1>
      <p className="mt-1 text-quiet">{places.length === 1 ? "Here is a place" : `Here are ${places.length} places`} chosen for you. Tell us what you think of each one.</p>
      <ul className={`mt-5 grid items-start gap-5 ${places.length > 1 ? "md:grid-cols-2 lg:grid-cols-3" : "max-w-md"}`}>
        {places.map((place) => <li key={place.id}><PlaceCard place={place} said={answers[place.id]} answer={(a) => answer(place.id, a)} /></li>)}
      </ul>
    </div>
  );
}

function PlaceCard({ place, said, answer }: { place: SharedPlace; said?: Answer; answer: (answer: Answer) => void | Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  const no = asking || (said && said !== "Liked");

  async function say(choice: Answer) {
    setState("sending");
    try {
      await answer(choice);
      setAsking(false);
      setState("ready");
    } catch {
      setState("failed");
    }
  }

  return (
    <article className="card overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small */}
      <img src={place.photo} alt={`Picture of ${place.title}`} className="aspect-3/2 w-full object-cover" />
      <div className="p-4">
        <h2 className="text-xl leading-tight font-bold break-words">{place.title}</h2>
        <p className="mt-1 flex items-center gap-1 text-quiet"><MapPin aria-hidden className="size-4 shrink-0" />{place.area}</p>
        <p className="display mt-2 text-2xl leading-tight">{place.price}</p>
        <p className="mt-2">{place.details}</p>
        {place.misses && <p className="mt-2 text-sm text-quiet">Differs from what you asked: {place.misses}</p>}
        <fieldset disabled={state === "sending"} className="mt-4 grid grid-cols-2 gap-2">
          <legend className="sr-only">What do you think of {place.title}?</legend>
          <button type="button" aria-pressed={said === "Liked" && !asking} onClick={() => say("Liked")} className="btn min-h-13 border-edge px-2 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"><ThumbsUp aria-hidden className="size-4" />I like it</button>
          <button type="button" aria-pressed={!!no} aria-expanded={!!no} onClick={() => setAsking(true)} className="btn min-h-13 border-edge px-2 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"><ThumbsDown aria-hidden className="size-4" />Not for me</button>
          {no && (
            <div role="group" aria-label="Why not?" className="col-span-full grid grid-cols-2 gap-2">
              <p className="col-span-full text-sm font-semibold">Why not?</p>
              {ANSWERS.slice(1).map((a) => <button key={a} type="button" aria-pressed={said === a} onClick={() => say(a)} className="btn border-edge px-2 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{a}</button>)}
            </div>
          )}
        </fieldset>
        <p role="status" className={`text-sm font-semibold ${state === "failed" ? "mt-3 text-late" : said && !asking ? "mt-3" : ""}`}>
          {state === "failed" ? "Not sent. Check your signal and tap again." : state === "sending" ? "Sending…" : said && !asking ? "Thank you. Your answer has been sent." : ""}
        </p>
      </div>
    </article>
  );
}
