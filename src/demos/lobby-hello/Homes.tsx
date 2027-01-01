"use client";

import { Megaphone } from "lucide-react";
import { todayInIndia } from "@/shared/format";
import { Home, type Tile } from "@/shared/ui/Home";
import { allFlats, boardOf, calendar, countFlats, slotText, takenIn, waiting, type Complex, type Person } from "./logic";
import { Entries, longDay } from "./parts";

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const comingUp = (c: Complex) => calendar(boardOf(c, ""), takenIn(c.bookings)).filter((e) => e.day >= todayInIndia());

const Notices = ({ c }: { c: Complex }) => c.notices.slice(0, 1).map((n) => (
  <p key={n.id} className="mb-5 flex gap-3 rounded-(--radius) bg-[#fdf0cf] p-3 text-[#4f3700]"><Megaphone aria-hidden className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 break-words"><strong className="font-bold">{n.title}</strong><span className="block">{n.text}</span></span></p>
));

/** For a resident or a family member. */
export function ResidentHome({ c, me, role }: { c: Complex; me: Person; role: "resident" | "family" }) {
  const today = todayInIndia();
  const all = comingUp(c);
  const event = all.find((e) => e.event);
  const mine = c.bookings.filter((b) => b.person === me.id && b.state !== "Refused" && b.day >= today).toSorted((a, b) => a.day.localeCompare(b.day) || a.slot - b.slot);
  const toPay = mine.filter((b) => b.state === "Held" && !b.paid).length;
  const people = c.people.filter((p) => p.flat === me.flat).length;
  const tiles: Tile[] = [
    { href: `#${role}/book`, title: "Book a place", text: "Hall, courts and lounge", badge: toPay ? `${toPay} to pay` : undefined, art: "court" },
    { href: `#${role}/calendar`, title: "Calendar", text: `${many(all.length, "thing")} coming up`, art: "calendar" },
    ...(role === "resident" ? [{ href: "#resident/flat", title: "My flat", text: many(people, "person", "people"), art: "family" } satisfies Tile] : []),
    { href: `#${role}/help`, title: "Help nearby", text: "Electrician, plumber, doctor", art: "tools" },
  ];
  return (
    <Home
      name={me.name} place={`Flat ${me.flat}`} tiles={tiles}
      now={event
        ? { label: "Next event", title: event.title, text: `${longDay(event.day)}, ${event.detail}`, action: "See calendar", href: `#${role}/calendar`, art: "terrace" }
        : { label: "Clubhouse", title: "Book your evening", text: "Pick a place, a day and a free time.", action: "Book now", href: `#${role}/book`, art: "hall" }}
    >
      <Notices c={c} />
      <h2 className="title text-lg">Your bookings</h2>
      <div className="mt-2">
        <Entries empty="You have none yet." entries={mine.flatMap((b) => {
          const f = c.facilities.find((x) => x.id === b.facility);
          return f ? [{ day: b.day, time: f.slots[b.slot][0], title: f.name, detail: `${slotText(f.slots[b.slot])}${b.state === "Booked" ? "" : b.paid ? ", payment being checked" : ", not paid yet"}`, event: false, held: b.state === "Held" }] : [];
        })} />
      </div>
    </Home>
  );
}

export function ManagementHome({ c }: { c: Complex }) {
  const { payments, people } = waiting(c);
  const count = payments.length + people.length;
  const flats = allFlats(c.towers);
  const coming = comingUp(c);
  return (
    <Home
      now={count
        ? { label: "Waiting for you", title: many(count, "request"), text: [payments.length && many(payments.length, "payment"), people.length && many(people.length, "new person", "new people")].filter(Boolean).join(" and "), action: "Answer them", href: "#approvals", art: "inbox" }
        : { label: "All answered", title: "Nothing is waiting", text: "New payments and residents come here.", action: "See calendar", href: "#calendar", art: "inbox" }}
      tiles={[
        { href: "#calendar", title: "Calendar", text: "Bookings and events", art: "calendar" },
        { href: "#flats", title: "Flats", text: `${countFlats(c, flats, "Approved")} of ${flats.length} registered`, art: "building" },
        { href: "#setup", title: "Set up", text: "Places, notices, services", art: "keys" },
        { href: "#link", title: "Residents' link", text: "Let them book by phone", badge: c.share ? "On" : undefined, art: "phone" },
      ]}
    >
      <Notices c={c} />
      <h2 className="title text-lg">Coming up</h2>
      <div className="mt-2"><Entries entries={coming.slice(0, 5)} empty="Nothing is planned." /></div>
    </Home>
  );
}
