import { addDays, addMonths, formatDate, formatTime, inr } from "../../shared/format.ts";
import { PLANS, REMIND_DAYS, TIMES, type Plan } from "./config.ts";

export type Member = { id: number; name: string; phone: string; plan: Plan; paidUntil: string };
export type Trainer = { id: number; name: string; skill: string; years: number; fee: number; times: string[] };
/** shortcut: the same openings apply every day, add a date when a gym needs different weekend hours. */
export type Slot = { time: string; places: number; open: boolean };
/** The fee is the trainer's, fixed at booking. It is 0 for a visit without a trainer. */
export type Booking = { id: number; memberId: number; date: string; time: string; trainerId: number | null; fee: number; paid: boolean };
export type Payment = { id: number; memberId: number; date: string; amount: number; purpose: string };
export type Gym = { members: Member[]; trainers: Trainer[]; slots: Slot[]; bookings: Booking[]; payments: Payment[] };
export type Standing = "Overdue" | "Due soon" | "Paid";

export function nextId(list: { id: number }[]): number {
  return Math.max(0, ...list.map((item) => item.id)) + 1;
}

export function standing(member: Member, today: string): Standing {
  if (member.paidUntil < today) return "Overdue";
  return member.paidUntil <= addDays(today, REMIND_DAYS) ? "Due soon" : "Paid";
}

/** Below 0 when the plan has run out. */
export function daysLeft(member: Member, today: string): number {
  return Math.round((Date.parse(member.paidUntil) - Date.parse(today)) / 86_400_000);
}

/** How many days the member's current plan lasts in all, and how many have gone. */
export function planDays(member: Member, today: string) {
  const all = Math.round((Date.parse(member.paidUntil) - Date.parse(addMonths(member.paidUntil, -PLANS[member.plan].months))) / 86_400_000);
  return { all, used: Math.min(all, Math.max(0, all - daysLeft(member, today))) };
}

export function dues(gym: Gym, member: Member, today: string) {
  const membership = standing(member, today) === "Paid" ? 0 : PLANS[member.plan].fee;
  const sessions = gym.bookings.filter((b) => b.memberId === member.id && b.fee > 0 && !b.paid);
  const purpose = [
    membership && `${member.plan.toLowerCase()} membership`,
    sessions.length && `${sessions.length} trainer ${sessions.length === 1 ? "session" : "sessions"}`,
  ].filter(Boolean).join(" and ");
  return { membership, total: sessions.reduce((sum, b) => sum + b.fee, membership), purpose };
}

/** Records one payment for everything the member owes. */
export function settle(gym: Gym, memberId: number, today: string): Gym {
  const member = gym.members.find((m) => m.id === memberId);
  if (!member) return gym;
  const { membership, total, purpose } = dues(gym, member, today);
  if (total === 0) return gym;
  const from = member.paidUntil > today ? member.paidUntil : today;
  return {
    ...gym,
    members: gym.members.map((m) => (m === member && membership ? { ...m, paidUntil: addMonths(from, PLANS[m.plan].months) } : m)),
    bookings: gym.bookings.map((b) => (b.memberId === memberId ? { ...b, paid: true } : b)),
    payments: [...gym.payments, { id: nextId(gym.payments), memberId, date: today, amount: total, purpose }],
  };
}

/** Takes one payment back and keeps everything else that has happened since. */
export function unsettle(now: Gym, before: Gym, memberId: number): Gym {
  const paid = nextId(before.payments);
  return {
    ...now,
    members: now.members.map((m) => (m.id === memberId ? before.members.find((old) => old.id === m.id) ?? m : m)),
    bookings: now.bookings.map((b) => (b.memberId === memberId ? before.bookings.find((old) => old.id === b.id) ?? b : b)),
    payments: now.payments.filter((p) => p.id !== paid),
  };
}

export function bookedAt(gym: Gym, date: string, time: string): Booking[] {
  return gym.bookings.filter((b) => b.date === date && b.time === time);
}

export function isPast(date: string, time: string, today: string, now: string): boolean {
  return date < today || (date === today && time <= now);
}

export function freeTrainers(gym: Gym, date: string, time: string): Trainer[] {
  const busy = bookedAt(gym, date, time).map((b) => b.trainerId);
  return gym.trainers.filter((t) => t.times.includes(time) && !busy.includes(t.id));
}

/** Why a member can't take this slot, or "" when they can. */
export function slotProblem(gym: Gym, memberId: number, date: string, time: string, today: string, now: string): string {
  const slot = gym.slots.find((s) => s.time === time);
  const booked = bookedAt(gym, date, time);
  if (!slot?.open) return "Closed";
  if (isPast(date, time, today, now)) return "Over";
  if (booked.some((b) => b.memberId === memberId)) return "You're booked";
  return booked.length >= slot.places ? "Full" : "";
}

/** Returns null when the slot or the trainer is no longer free. */
export function book(gym: Gym, wanted: Pick<Booking, "memberId" | "date" | "time" | "trainerId">, today: string, now: string): Gym | null {
  if (slotProblem(gym, wanted.memberId, wanted.date, wanted.time, today, now)) return null;
  const trainer = freeTrainers(gym, wanted.date, wanted.time).find((t) => t.id === wanted.trainerId);
  if (wanted.trainerId !== null && !trainer) return null;
  return { ...gym, bookings: [...gym.bookings, { ...wanted, id: nextId(gym.bookings), fee: trainer?.fee ?? 0, paid: false }] };
}

export function feeReminder(gym: Gym, member: Member, gymName: string, today: string): string {
  const { membership, total, purpose } = dues(gym, member, today);
  const when = !membership ? "" : member.paidUntil < today ? ` It ran out on ${formatDate(member.paidUntil)}.` : ` It runs until ${formatDate(member.paidUntil)}.`;
  return `Hello ${member.name}, this is a reminder from ${gymName}. ${inr(total)} is due for your ${purpose}.${when} You can pay by UPI or at the front desk.`;
}

export function visitReminder(member: Member, booking: Booking, trainer: string, gymName: string): string {
  return `Hello ${member.name}, see you at ${gymName} on ${formatDate(booking.date)} at ${formatTime(booking.time)}${trainer && ` with ${trainer}`}. Please reply if you can't come, so someone else can take the place.`;
}

/** Made-up members and trainers. */
export function sampleGym(today: string): Gym {
  const people: [string, Plan, number][] = [
    ["Arjun", "Monthly", -9], ["Priya", "Quarterly", 3], ["Sameer", "Monthly", 18], ["Nisha", "Yearly", 210],
    ["Vikram", "Monthly", -2], ["Ayesha", "Quarterly", 47], ["Rohan", "Monthly", 5], ["Tanya", "Monthly", 24],
  ];
  const morning = TIMES.slice(0, 5);
  const evening = TIMES.slice(5);
  const visits: [number, number, string, number | null, boolean][] = [
    [2, 0, "07:00", 1, true], [3, 0, "07:00", null, false], [6, 0, "18:00", null, false], [4, 0, "19:00", 2, true], [8, 0, "19:00", null, false],
    [1, 1, "07:00", null, false], [3, 1, "07:00", 1, false], [6, 1, "07:00", null, false], [7, 1, "18:00", 3, false], [2, 1, "18:00", null, false],
    [4, 1, "18:00", 2, true], [8, 2, "19:00", 3, false],
  ];
  const trainers: Trainer[] = [
    { id: 1, name: "Kabir", skill: "Strength training", years: 8, fee: 400, times: morning },
    { id: 2, name: "Leena", skill: "Weight loss and cardio", years: 5, fee: 350, times: evening },
    { id: 3, name: "Dev", skill: "Yoga and mobility", years: 11, fee: 300, times: ["06:00", "07:00", "18:00", "19:00"] },
  ];
  return {
    trainers,
    members: people.map(([name, plan, days], i) => ({ id: i + 1, name, phone: "", plan, paidUntil: addDays(today, days) })),
    slots: TIMES.map((time) => ({ time, places: ["07:00", "18:00"].includes(time) ? 4 : 10, open: time !== "10:00" })),
    bookings: visits.map(([memberId, day, time, trainerId, paid], i) => ({
      id: i + 1, memberId, date: addDays(today, day), time, trainerId, paid, fee: trainers.find((t) => t.id === trainerId)?.fee ?? 0,
    })),
    payments: [
      { id: 1, memberId: 3, date: addDays(today, -12), amount: PLANS.Monthly.fee, purpose: "monthly membership" },
      { id: 2, memberId: 8, date: addDays(today, -6), amount: PLANS.Monthly.fee, purpose: "monthly membership" },
      { id: 3, memberId: 2, date: today, amount: 400, purpose: "1 trainer session" },
      { id: 4, memberId: 4, date: today, amount: 700, purpose: "2 trainer sessions" },
    ],
  };
}
