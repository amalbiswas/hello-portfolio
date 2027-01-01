"use client";

import { BellRing, CalendarClock, House, ListOrdered } from "lucide-react";
import { Nunito } from "next/font/google";
import { useState } from "react";
import { inr, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { AppShell, type Tab } from "@/shared/ui/AppShell";
import { useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { Booking } from "./Booking";
import { defaultConfig } from "./config";
import { sampleVisits, STATUSES, type Status, type Visit } from "./logic";
import { ClinicHome } from "./ClinicHome";
import { Reception } from "./Reception";
import "./theme.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", preload: false });

type Config = typeof defaultConfig;

const store = createLocalStore<Visit[]>(
  "clinic-desk-demo",
  parseAs<Visit[]>([{
    id: "number", date: (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v), time: (v) => typeof v === "string" && /^\d\d:\d\d$/.test(v),
    name: "string", phone: "string", service: "string", fee: "number", paid: "boolean", status: (v) => STATUSES.includes(v as Status),
  }]),
  () => sampleVisits(todayInIndia()),
);

const TABS: Tab[] = [
  { hash: "", label: "Home", icon: House },
  { hash: "#queue", label: "Queue", icon: ListOrdered },
  { hash: "#times", label: "Free times", icon: CalendarClock, phoneOnly: true },
  { hash: "#reminders", label: "Reminders", icon: BellRing },
];

export default function ClinicDesk({ config = defaultConfig }: { config?: Config }) {
  const visits = store.use();
  const hash = useHash();
  const [payingId, setPayingId] = useState<number | null>(null);
  const [toast, showToast] = useToast();

  if (!visits) return <p className="p-8">Opening today&apos;s queue…</p>;

  const paying = visits.find((v) => v.id === payingId);
  const booking = hash === "#book";
  const put = (changed: Visit[]) => store.update((list) => list.map((v) => changed.find((c) => c.id === v.id) ?? v));
  /** Saves the changed visits. Undo puts back only those. */
  const save = (changed: Visit[], message: string) => {
    const before = visits.filter((v) => changed.some((c) => c.id === v.id));
    put(changed);
    showToast(message, () => put(before));
  };
  const remind = (visit: Visit) => {
    put([{ ...visit, reminded: true }]);
    showToast("WhatsApp message ready");
  };
  const add = (visit: Omit<Visit, "id">) => {
    const id = Math.max(0, ...visits.map((v) => v.id)) + 1;
    store.set([...visits, { ...visit, id }]);
    return id;
  };

  return (
    <AppShell
      brand={config} trade="clinic-desk" fonts={nunito.variable}
      tabs={booking ? [] : TABS}
      other={booking ? { label: "Clinic", hash: "" } : { label: "Patient", hash: "#book" }}
      onSample={() => {
        store.reset();
        window.location.hash = "";
        showToast("Sample data loaded");
      }}
    >
      {booking
        ? <Booking visits={visits} add={add} pay={setPayingId} showToast={showToast} />
        : hash !== "#queue" && hash !== "#times" && hash !== "#reminders" ? <ClinicHome visits={visits} />
        : <Reception visits={visits} clinic={config.companyName} tab={hash} save={save} remind={remind} add={add} pay={setPayingId} showToast={showToast} />}
      {paying && (
        <UpiModal
          name={paying.name} phone={paying.phone} purpose={paying.service} amount={paying.fee}
          payee={config.companyName} upiId={config.upiId} close={() => setPayingId(null)}
          paid={() => {
            save([{ ...paying, paid: true }], `${inr(paying.fee)} marked as paid`);
            setPayingId(null);
          }}
        />
      )}
      {toast}
    </AppShell>
  );
}
