"use client";

import { ChevronLeft, ChevronRight, Megaphone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { addMonths, formatDate, todayInIndia } from "@/shared/format";
import { Modal } from "@/shared/ui/kit";
import { calendar, monthGrid, type Board, type Entry, type Taken } from "./logic";

export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
export const longDay = (day: string) => `${weekday(day)} ${formatDate(day)}`;

export const Title = ({ text, sub, children }: { text: string; sub?: string; children?: ReactNode }) => (
  <div className="flex items-start justify-between gap-3">
    <div className="min-w-0"><h1 className="text-2xl leading-tight lg:text-3xl">{text}</h1>{sub && <p className="text-quiet">{sub}</p>}</div>{children}
  </div>
);

export function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="card mx-auto max-w-md p-6 text-center"><h1 className="text-2xl">{title}</h1><p className="mt-2 text-quiet">{text}</p>{children}</div>;
}

/** A small form in a window. `save` gets the trimmed answers, and returns a problem to show, or "". */
export function FormModal({ title, button = "Save", close, save, children }: { title: string; button?: string; close: () => void; save: (answers: Record<string, string>) => string | Promise<string>; children: ReactNode }) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={close}>
      <form className="grid gap-4" onSubmit={async (event) => {
        event.preventDefault();
        const answers = Object.fromEntries([...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
        setBusy(true);
        const wrong = await save(answers);
        setBusy(false);
        if (wrong) setProblem(wrong); else close();
      }}>
        {children}
        {problem && <p role="alert" className="font-semibold text-late">{problem}</p>}
        <button className="btn btn-primary min-h-12" disabled={busy}>{busy ? "Saving…" : button}</button>
      </form>
    </Modal>
  );
}
/** Needs at least one letter or number, not only spaces. */
export const TEXT = { required: true, pattern: ".*\\S.*", title: "Please fill this in" };

export const Entries = ({ entries, empty }: { entries: Entry[]; empty: string }) => entries.length === 0 ? <p className="py-4 text-quiet">{empty}</p> : (
  <ul className="divide-y divide-line border-y border-line">
    {entries.map((e, i) => (
      <li key={i} className="flex gap-4 py-2.5">
        <p className="w-12 shrink-0 text-quiet">{weekday(e.day)}<span className="block text-lg leading-tight font-bold text-ink">{e.day.slice(8)}</span></p>
        <p className="min-w-0 break-words"><strong className={`font-semibold ${e.event ? "text-brand" : ""}`}>{e.title}</strong><span className="block text-quiet">{e.detail}</span></p>
      </li>
    ))}
  </ul>
);

/** Bookings, events and notices, the same for everyone. */
export function Calendar({ board, taken, children }: { board: Board; taken: Taken[]; children?: ReactNode }) {
  const today = todayInIndia();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState("");
  const all = calendar(board, taken);
  const turn = (by: number) => { setMonth(addMonths(`${month}-01`, by).slice(0, 7)); setPicked(""); };
  const name = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const shown = all.filter((e) => (picked ? e.day === picked : e.day.startsWith(month) && e.day >= today));
  return (
    <div className="mx-auto max-w-6xl">
      <Title text="Calendar">{children}</Title>
      {board.notices.map((n) => (
        <p key={n.id} className="mt-3 flex gap-3 rounded-(--radius) bg-[#fdf0cf] p-3 text-[#4f3700]"><Megaphone aria-hidden className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 break-words"><strong className="font-bold">{n.title}</strong><span className="block">{n.text}</span></span></p>
      ))}
      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <section aria-label={name}>
          <div className="flex items-center justify-between">
            <button type="button" className="btn px-3 hover:bg-ink/10" aria-label="Month before" onClick={() => turn(-1)}><ChevronLeft aria-hidden className="size-5" /></button>
            <h2 className="title text-lg">{name}</h2>
            <button type="button" className="btn px-3 hover:bg-ink/10" aria-label="Month after" onClick={() => turn(1)}><ChevronRight aria-hidden className="size-5" /></button>
          </div>
          <div className="-mx-3 grid grid-cols-7 sm:mx-0">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} aria-hidden className="py-1 text-center text-sm text-quiet">{d}</span>)}
            {monthGrid(month).map((day, i) => {
              if (!day) return <span key={i} />;
              const there = all.filter((e) => e.day === day);
              return (
                <button key={i} type="button" aria-pressed={picked === day} aria-label={`${longDay(day)}, ${there.length || "nothing"} planned`} onClick={() => setPicked(picked === day ? "" : day)}
                  className={`flex min-h-14 flex-col items-center gap-1 rounded-(--control-radius) pt-1.5 hover:bg-ink/5 aria-pressed:bg-ink aria-pressed:text-white lg:min-h-18 ${day < today ? "text-quiet" : ""}`}>
                  <span className={`grid size-7 place-items-center rounded-full ${day === today ? "bg-brand font-bold text-on-brand" : ""}`}>{Number(day.slice(8))}</span>
                  <span className="flex gap-0.5">{there.slice(0, 3).map((e, n) => <span key={n} className={`h-1.5 rounded-full ${e.event ? "w-4 bg-[#c98a1b]" : "w-1.5 bg-[#8f86c9]"}`} />)}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex flex-wrap gap-x-5 text-sm text-quiet"><span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-[#8f86c9]" />Booking</span><span className="flex items-center gap-2"><span className="h-1.5 w-4 rounded-full bg-[#c98a1b]" />Event</span></p>
        </section>
        <section aria-labelledby="coming">
          <h2 id="coming" className="title mb-2 text-lg">{picked ? longDay(picked) : "Coming up"}</h2>
          <Entries entries={shown} empty="Nothing is planned." />
          <p className="mt-3 text-sm text-quiet">Names of people who booked are never shown here.</p>
        </section>
      </div>
    </div>
  );
}
