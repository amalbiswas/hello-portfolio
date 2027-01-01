"use client";

import { addDays, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { Home } from "@/shared/ui/Home";
import { SLOTS } from "./config";
import { isFree, type Visit } from "./logic";

export function ClinicHome({ visits }: { visits: Visit[] }) {
  const today = todayInIndia(), clock = timeInIndia();
  const day = visits.filter((v) => v.date === today).toSorted((a, b) => a.time.localeCompare(b.time));
  const inside = day.find((v) => v.status === "With dentist");
  const waiting = day.filter((v) => v.status === "Arrived");
  const next = [...waiting, ...day.filter((v) => v.status === "Booked")];
  const free = Object.values(SLOTS).flat().filter((time) => isFree(visits, today, time, today, clock)).length;
  const toRemind = visits.filter((v) => v.date === addDays(today, 1) && v.status === "Booked" && !v.reminded).length;
  const came = day.filter((v) => v.status !== "No-show");
  const received = came.reduce((sum, v) => sum + (v.paid ? v.fee : 0), 0);
  const due = came.reduce((sum, v) => sum + (v.paid ? 0 : v.fee), 0);
  return (
    <Home
      now={inside ? { label: "With the dentist now", title: inside.name, text: `${inside.service}${waiting[0] ? `. ${waiting[0].name} is waiting.` : ""}`, action: "Open the queue", href: "#queue", art: "tooth" }
        : waiting[0] ? { label: "Ready to go in", title: waiting[0].name, text: waiting[0].service, action: "Open the queue", href: "#queue", art: "tooth" }
        : { label: "Nobody is waiting", title: next[0] ? `${next[0].name} at ${formatTime(next[0].time)}` : "No more visits today", text: next[0]?.service ?? "Free times can still be booked.", action: "Open the queue", href: "#queue", art: "tooth" }}
      tiles={[
        { href: "#queue", title: "Queue", text: `${day.length} today`, badge: waiting.length ? `${waiting.length} waiting` : undefined, art: "queue" },
        { href: "#times", title: "Book a visit", text: free ? `${free} free times today` : "Today is full", art: "calendar" },
        { href: "#reminders", title: "Reminders", text: "For tomorrow's patients", badge: toRemind ? `${toRemind} to send` : undefined, art: "bell" },
        { href: "#book", title: "Patient page", text: "What patients see", art: "phone" },
      ]}
    >
      <h2 className="font-bold">Next today</h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {next.slice(0, 4).map((v) => <li key={v.id} className="flex gap-4 py-2.5"><strong className="w-20 shrink-0 font-extrabold whitespace-nowrap">{formatTime(v.time)}</strong><span className="min-w-0 break-words"><strong className="font-bold">{v.name}</strong><span className="block text-quiet">{v.service}</span></span></li>)}
      </ul>
      {next.length === 0 && <p className="mt-2 text-quiet">No more visits today.</p>}
      <dl className="mt-5 grid grid-cols-2 gap-3">
        <div><dt className="text-quiet">Received today</dt><dd className="text-2xl font-extrabold">{inr(received)}</dd></div>
        <div><dt className="text-quiet">Still to collect</dt><dd className="text-2xl font-extrabold">{inr(due)}</dd></div>
      </dl>
    </Home>
  );
}
