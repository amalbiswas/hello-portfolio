import { addDays, formatDate, formatTime } from "../../shared/format.ts";
import { SERVICES, SLOTS } from "./config.ts";

export const STATUSES = ["Booked", "Arrived", "With dentist", "Completed", "No-show"] as const;
export type Status = (typeof STATUSES)[number];
export type Visit = {
  id: number; date: string; time: string; name: string; phone: string;
  service: string; fee: number; paid: boolean; status: Status; reminded?: boolean;
};

/** Each time of the day has its own number, so a token never changes. */
export const token = (time: string) => `D-${String(Object.values(SLOTS).flat().indexOf(time) + 1).padStart(2, "0")}`;

/** A calendar file for one visit, half an hour long, in Indian time. */
export function calendarFile(visit: Visit, clinic: string): string {
  const at = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
  const start = Date.parse(`${visit.date}T${visit.time}:00+05:30`);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClinicFullHouse demo//EN", "BEGIN:VEVENT", `UID:visit-${visit.id}-${visit.date}@clinicfullhouse.example`, `DTSTAMP:${at(start)}`, `DTSTART:${at(start)}`, `DTEND:${at(start + 1800000)}`, `SUMMARY:${visit.service} at ${clinic}`, "END:VEVENT", "END:VCALENDAR"];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

export function previousStatus(status: Status): Status | null {
  return status === "Booked" ? null : status === "Arrived" || status === "No-show" ? "Booked" : "Arrived";
}

/** The visits that change when whoever is with the dentist leaves and the next patient, if any, goes in. */
export function callIn(day: Visit[], next?: Visit): Visit[] {
  const leaving = day.filter((v) => v.status === "With dentist" && v.id !== next?.id).map((v): Visit => ({ ...v, status: "Completed" }));
  return next ? [...leaving, { ...next, status: "With dentist" }] : leaving;
}

/** A no-show frees its slot. */
export function isFree(visits: Visit[], date: string, time: string, today: string, now: string): boolean {
  if (date < today || (date === today && time <= now)) return false;
  return !visits.some((v) => v.date === date && v.time === time && v.status !== "No-show");
}

/** What a slot shows. A no-show stays visible only until the slot can be booked again. */
export function slotState(visits: Visit[], date: string, time: string, today: string, now: string): { visit?: Visit; label: Status | "Free" | "Past" } {
  const there = visits.filter((v) => v.date === date && v.time === time);
  const visit = there.find((v) => v.status !== "No-show") ?? (isFree(visits, date, time, today, now) ? undefined : there[0]);
  return { visit, label: visit?.status ?? (isFree(visits, date, time, today, now) ? "Free" : "Past") };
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
    [0, "10:00", "Anita", 1, true, "Completed"],
    [0, "10:30", "Rahul", 0, true, "With dentist"],
    [0, "11:00", "Meera", 2, false, "Arrived"],
    [0, "11:30", "Imran", 3, false, "No-show"],
    [0, "14:00", "Joseph", 0, false, "Booked"],
    [0, "17:30", "Kavita", 1, true, "Booked"],
    [1, "10:30", "Suresh", 2, false, "Booked"],
    [1, "12:00", "Farah", 0, true, "Booked"],
  ];
  return rows.map(([day, time, name, s, paid, status], i) => ({
    id: i + 1, date: addDays(today, day), time, name, phone: "", service: SERVICES[s].name, fee: SERVICES[s].fee, paid, status,
  }));
}
