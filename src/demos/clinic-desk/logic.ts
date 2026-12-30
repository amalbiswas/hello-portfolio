import { addDays, formatDate, formatTime } from "../../shared/format.ts";
import { SERVICES } from "./config.ts";

export const STATUSES = ["Booked", "Arrived", "Completed", "No-show"] as const;
export type Status = (typeof STATUSES)[number];
export type Visit = {
  id: number; date: string; time: string; name: string; phone: string;
  service: string; fee: number; paid: boolean; status: Status;
};

export function nextStatus(status: Status): Status | null {
  return status === "Booked" ? "Arrived" : status === "Arrived" ? "Completed" : null;
}

export function previousStatus(status: Status): Status | null {
  return status === "Booked" ? null : status === "Completed" ? "Arrived" : "Booked";
}

/** A no-show frees its slot. */
export function isFree(visits: Visit[], date: string, time: string, today: string, now: string): boolean {
  if (date < today || (date === today && time <= now)) return false;
  return !visits.some((v) => v.date === date && v.time === time && v.status !== "No-show");
}

export function reminder(visit: Visit, clinic: string): string {
  return (
    `Hello ${visit.name}, this is a reminder from ${clinic}. Your ${visit.service} is on ${formatDate(visit.date)} at ${formatTime(visit.time)}. ` +
    "Please reply if you need to change the time."
  );
}

/** Made-up patients. */
export function sampleVisits(today: string): Visit[] {
  const rows: [number, string, string, number, boolean, Status][] = [
    [0, "10:00", "Anita (sample)", 1, true, "Completed"],
    [0, "10:30", "Rahul (sample)", 0, true, "Arrived"],
    [0, "11:00", "Meera (sample)", 2, false, "Arrived"],
    [0, "11:30", "Imran (sample)", 3, false, "No-show"],
    [0, "14:00", "Joseph (sample)", 0, false, "Booked"],
    [0, "17:30", "Kavita (sample)", 1, true, "Booked"],
    [1, "10:30", "Suresh (sample)", 2, false, "Booked"],
    [1, "12:00", "Farah (sample)", 0, true, "Booked"],
  ];
  return rows.map(([day, time, name, s, paid, status], i) => ({
    id: i + 1, date: addDays(today, day), time, name, phone: "", service: SERVICES[s].name, fee: SERVICES[s].fee, paid, status,
  }));
}
