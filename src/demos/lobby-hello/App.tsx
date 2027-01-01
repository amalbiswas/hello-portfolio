"use client";

import { Building2, CalendarDays, CalendarPlus, DoorOpen, House, Inbox, Phone as PhoneIcon, Search, Settings } from "lucide-react";
import { Red_Hat_Text } from "next/font/google";
import { useEffect, useEffectEvent, useRef } from "react";
import { useHash } from "@/shared/localStore";
import { AppShell, type Tab } from "@/shared/ui/AppShell";
import { useToast } from "@/shared/ui/kit";
import { defaultConfig } from "./config";
import { Gate, Help } from "./Gate";
import { ManagementHome, ResidentHome } from "./Homes";
import { boardOf, receive, shareOpen, takenIn, unshare, type Complex } from "./logic";
import { Approvals, Flats, ManagementCalendar, Setup, ShareLink } from "./Management";
import { Calendar } from "./parts";
import { HereBook, MyFlat, Phone, viewer } from "./Resident";
import { closeLink, sync } from "./shared";
import { answers, store, type Toast } from "./store";
import "./theme.css";

const redhat = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-redhat", preload: false });

const HOME = { label: "Home", icon: House }, CALENDAR = { label: "Calendar", icon: CalendarDays }, HELP = { label: "Help", icon: PhoneIcon };
const MANAGEMENT: Tab[] = [
  { hash: "", ...HOME }, { hash: "#approvals", label: "Approvals", icon: Inbox }, { hash: "#calendar", ...CALENDAR }, { hash: "#flats", label: "Flats", icon: Building2 }, { hash: "#setup", label: "Set up", icon: Settings },
];
const TABS: Record<string, Tab[]> = {
  resident: [{ hash: "#resident", ...HOME }, { hash: "#resident/book", label: "Book", icon: CalendarPlus }, { hash: "#resident/calendar", ...CALENDAR }, { hash: "#resident/flat", label: "My flat", icon: DoorOpen }, { hash: "#resident/help", ...HELP }],
  family: [{ hash: "#family", ...HOME }, { hash: "#family/book", label: "Book", icon: CalendarPlus }, { hash: "#family/calendar", ...CALENDAR }, { hash: "#family/help", ...HELP }],
  security: [{ hash: "#security", label: "Gate", icon: Search }, { hash: "#security/calendar", ...CALENDAR }, { hash: "#security/help", ...HELP }],
};
const ROLES = [{ label: "Management", hash: "" }, { label: "Resident", hash: "#resident" }, { label: "Family", hash: "#family" }, { label: "Security", hash: "#security" }];
const CHECK_EVERY = 3000;

/** Sends a changed calendar to residents' phones and brings their requests in, while the link is open. */
function useRequests(c: Complex | null, upiId: string, showToast: Toast) {
  const staff = c && shareOpen(c) ? c.share!.staff : null;
  const now = c && staff ? JSON.stringify(boardOf(c, upiId)) : "";
  const sent = useRef("");
  const running = useRef(false);

  const check = useEffectEvent(async () => {
    // One at a time, so an older answer can't overwrite a newer one.
    if (!staff || running.current) return;
    running.current = true;
    const sending = now, before = answers.given;
    try {
      const got = await sync(staff, sending === sent.current ? null : JSON.parse(sending));
      sent.current = sending;
      if (got && before === answers.given) {
        const known = new Set([...c!.people, ...c!.bookings].map((x) => x.id));
        const arrived = [...got.people.filter((p) => p.state === "Waiting"), ...got.bookings.filter((b) => b.state === "Held")].filter((x) => !known.has(x.id));
        store.update((latest) => (latest.share?.staff === staff ? receive(latest, got.people, got.bookings) : latest));
        if (arrived.length) showToast(arrived.length === 1 ? "A new request has come in" : `${arrived.length} new requests have come in`);
      } else if (!got) {
        store.update(unshare);
        showToast("The residents' link has closed");
      }
    } catch {
      // A missed check is harmless: the next one sends and brings the same things.
    }
    running.current = false;
  });

  useEffect(() => {
    if (!staff) return;
    sent.current = "";
    const look = () => void check();
    // Kept on while the page is hidden, because management may have another window in front.
    const timer = setInterval(look, CHECK_EVERY);
    return () => clearInterval(timer);
  }, [staff]);
  // A change goes out at once. If a check is under way, the next one takes it.
  useEffect(() => { if (now) void check(); }, [now]);
}

export default function LobbyHello({ config = defaultConfig }: { config?: typeof defaultConfig }) {
  const c = store.use();
  const [view, id, more] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  // A resident's phone has its own sample complex in storage, and must not act for it.
  const onPhone = view === "join";
  useRequests(onPhone ? null : c, config.upiId, showToast);

  if (!c) return <p className="p-8">Opening the lobby…</p>;
  const role = view in TABS ? view : "";
  const me = role === "resident" || role === "family" ? viewer(c, role) : undefined;
  const calendar = <Calendar board={boardOf(c, config.upiId)} taken={takenIn(c.bookings)} />;
  const phoneTabs: Tab[] = [{ hash: `#join/${id}`, label: "Book", icon: CalendarPlus }, { hash: `#join/${id}/calendar`, ...CALENDAR }];

  let screen;
  if (onPhone) screen = <Phone key={id} guest={id ?? ""} place={more} showToast={showToast} />;
  else if (role && id === "calendar") screen = calendar;
  else if (role && id === "help") screen = <Help c={c} me={me} showToast={showToast} />;
  else if (role === "security") screen = <Gate c={c} showToast={showToast} />;
  else if (role === "resident" && id === "flat" && me) screen = <MyFlat c={c} me={me} showToast={showToast} />;
  else if (role && id === "book" && me) screen = <HereBook key={role} c={c} me={me} config={config} showToast={showToast} />;
  else if ((role === "resident" || role === "family") && me) screen = <ResidentHome c={c} me={me} role={role} />;
  else if (view === "calendar") screen = <ManagementCalendar c={c} config={config} showToast={showToast} />;
  else if (view === "flats") screen = <Flats c={c} showToast={showToast} />;
  else if (view === "setup") screen = <Setup c={c} showToast={showToast} />;
  else if (view === "link") screen = <ShareLink c={c} config={config} showToast={showToast} />;
  else if (view === "approvals") screen = <Approvals c={c} showToast={showToast} />;
  else screen = <ManagementHome c={c} />;

  return (
    <AppShell
      brand={config}
      trade="lobby-hello"
      fonts={redhat.variable}
      tabs={onPhone ? phoneTabs : role ? TABS[role] : MANAGEMENT}
      at={view === "link" ? "" : undefined}
      viewAs={onPhone ? undefined : { hash: role && `#${role}`, options: ROLES }}
      onSample={onPhone ? undefined : () => {
        // The old link would lead nowhere. If there is no signal, it closes by itself within a day.
        if (c.share) closeLink(c.share.staff).catch(() => {});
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
