import { addDays, addMonths, formatDate, formatTime, inr } from "../../shared/format.ts";
import { CLOSE, OPEN, PLAN_NOTICE, SERVICE_NOTICE, type Service, type Trade } from "./config.ts";

/** Parts and extra work are kept out of `price`, so they aren't charged again next time. Visits in a yearly plan share `planUntil`, and the first one carries the whole price. */
export type Visit = {
  id: number; customer: string; phone: string; area: string; service: string; date: string; hour: number; hours: number;
  price: number; advance: number; paid: number; every: number; planUntil: string; done: boolean; extra: string; extraPrice: number;
};
export type Request = Pick<Visit, "customer" | "phone" | "area" | "date" | "hour" | "price"> & { service: Service; repeat: Repeat };
export type Repeat = "once" | "remind" | "plan";
export type CallKind = "Visit missed" | "Service due" | "Plan ending" | "Advance not paid" | "Money to collect";
export type Call = { kind: CallKind; visit: Visit; amount: number; detail: string };

export const clock = (hour: number) => formatTime(`${hour}:00`);
export const total = (visit: Visit) => visit.price + visit.extraPrice;
export const balance = (visit: Visit) => total(visit) - visit.paid;
export const nextId = (visits: Visit[]) => Math.max(0, ...visits.map((v) => v.id)) + 1;
const when = (visit: Visit) => `${visit.date} ${String(visit.hour).padStart(2, "0")}`;
export const inOrder = (a: Visit, b: Visit) => when(a).localeCompare(when(b));

/** shortcut: customers are matched by name and phone, give them their own list when two can share both. */
export const sameCustomer = (a: Pick<Visit, "customer" | "phone">, b: Pick<Visit, "customer" | "phone">) =>
  a.customer.toLowerCase() === b.customer.toLowerCase() && a.phone === b.phone;

export function isFree(visits: Visit[], date: string, hour: number, hours: number, except = 0): boolean {
  return hour >= OPEN && hour + hours <= CLOSE &&
    !visits.some((v) => v.date === date && v.id !== except && hour < v.hour + v.hours && v.hour < hour + hours);
}

/** The start times still open on a day. Hours that have begun today are left out. */
export function freeHours(visits: Visit[], date: string, hours: number, today: string, now: number, except = 0): number[] {
  return Array.from({ length: CLOSE - OPEN }, (_, i) => OPEN + i)
    .filter((hour) => (date > today || (date === today && hour > now)) && isFree(visits, date, hour, hours, except));
}

/** The wanted time if it is free, or the next free one, moving to a later day when the day is full. */
function firstFree(visits: Visit[], date: string, hour: number, hours: number): { date: string; hour: number } {
  for (let day = date; ; day = addDays(day, 1)) {
    for (let i = 0; i < CLOSE - OPEN; i++) {
      const start = OPEN + ((hour - OPEN + i) % (CLOSE - OPEN));
      if (isFree(visits, day, start, hours)) return { date: day, hour: start };
    }
  }
}

export type Gap = { from: number; to: number };

/** A day's visits with the free gaps between them. */
export function dayPlan(visits: Visit[], date: string, today: string, now: number): (Visit | Gap)[] {
  const plan: (Visit | Gap)[] = [];
  let free = date < today ? CLOSE : date === today ? Math.max(OPEN, now + 1) : OPEN;
  for (const visit of visits.filter((v) => v.date === date).toSorted(inOrder)) {
    if (visit.hour > free) plan.push({ from: free, to: visit.hour });
    plan.push(visit);
    free = Math.max(free, visit.hour + visit.hours);
  }
  if (free < CLOSE) plan.push({ from: free, to: CLOSE });
  return plan;
}

export const planVisits = (service: Service) => 12 / service.every;

/** Returns null when the time is no longer free. */
export function book(visits: Visit[], { service, repeat, ...wanted }: Request, trade: Trade, today: string, now: number): Visit[] | null {
  if (!freeHours(visits, wanted.date, service.hours, today, now).includes(wanted.hour)) return null;
  const plan = repeat === "plan" && service.every > 0;
  const result = [...visits];
  for (let i = 0; i < (plan ? planVisits(service) : 1); i++) {
    const price = i === 0 ? wanted.price : 0;
    result.push({
      ...wanted, ...firstFree(result, addMonths(wanted.date, i * service.every), wanted.hour, service.hours),
      id: nextId(result), service: service.name, hours: service.hours, price, advance: Math.round((price * trade.advance) / 100), paid: 0,
      every: repeat === "once" ? 0 : service.every, planUntil: plan ? addMonths(wanted.date, 12) : "", done: false, extra: "", extraPrice: 0,
    });
  }
  return result;
}

export function finish(visit: Visit, extra: string, amount: number): Visit {
  return { ...visit, done: true, extra: amount > 0 ? extra : "", extraPrice: amount };
}

/** Everything that would lose money if it were forgotten. */
export function wakeUpCalls(visits: Visit[], today: string): Call[] {
  const calls: Call[] = [];
  for (const visit of visits.toSorted(inOrder)) {
    if (!visit.done && visit.date < today) calls.push({ kind: "Visit missed", visit, amount: 0, detail: `It was planned for ${formatDate(visit.date)}` });
    if (!visit.done && visit.date >= today && visit.advance > visit.paid)
      calls.push({ kind: "Advance not paid", visit, amount: visit.advance - visit.paid, detail: `Visit on ${formatDate(visit.date)}` });
    if (visit.done && balance(visit) > 0) calls.push({ kind: "Money to collect", visit, amount: balance(visit), detail: `Finished on ${formatDate(visit.date)}` });

    const related = visits.filter((v) => v.service === visit.service && sameCustomer(v, visit));
    if (related.some((v) => v !== visit && (inOrder(v, visit) > 0 || (inOrder(v, visit) === 0 && v.id > visit.id)))) continue;
    if (visit.planUntil) {
      if (visit.planUntil <= addDays(today, PLAN_NOTICE)) {
        const price = related.filter((v) => v.planUntil === visit.planUntil).reduce((sum, v) => sum + v.price, 0);
        calls.push({ kind: "Plan ending", visit, amount: price, detail: `${visit.planUntil < today ? "Ended" : "Ends"} on ${formatDate(visit.planUntil)}` });
      }
    } else if (visit.done && visit.every && nextDue(visit) <= addDays(today, SERVICE_NOTICE))
      calls.push({ kind: "Service due", visit, amount: visit.price, detail: `Due on ${formatDate(nextDue(visit))}` });
  }
  return calls.toSorted((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
}
const KINDS: CallKind[] = ["Visit missed", "Service due", "Plan ending", "Advance not paid", "Money to collect"];

export const nextDue = (visit: Visit) => addMonths(visit.date, visit.every);

export function callMessage({ kind, visit, amount }: Call, business: string): string {
  const service = visit.service;
  const text = {
    "Visit missed": `we missed your ${service} on ${formatDate(visit.date)}. Which day suits you for a new visit?`,
    "Service due": `your ${service} is due on ${formatDate(nextDue(visit))}. Which day suits you?`,
    "Plan ending": `your yearly plan for ${service} runs until ${formatDate(visit.planUntil)}. The next year is ${inr(amount)}. Shall I renew it?`,
    "Advance not paid": `please pay the advance of ${inr(amount)} to confirm your ${service} on ${formatDate(visit.date)} at ${clock(visit.hour)}.`,
    "Money to collect": `thank you for choosing us. ${inr(amount)} is left to pay for your ${service} on ${formatDate(visit.date)}.`,
  }[kind];
  return `Hello ${visit.customer}, this is ${business}. ${text[0].toUpperCase()}${text.slice(1)}`;
}

export function visitMessage(visit: Visit, business: string): string {
  const cost = total(visit) === 0 ? "It is part of your yearly plan." : balance(visit) > 0 ? `To pay: ${inr(balance(visit))}.` : "It is fully paid.";
  return `Hello ${visit.customer}, this is ${business}. Your ${visit.service} is on ${formatDate(visit.date)} at ${clock(visit.hour)}. ${cost} Please reply if you need another time.`;
}

/** How long until a visit starts, for the top of the day. `now` is in minutes since midnight. */
export function startsIn(visit: Visit, now: number): string {
  const left = visit.hour * 60 - now;
  if (left <= 0) return -left < visit.hours * 60 ? "now" : `was at ${clock(visit.hour)}`;
  if (left < 60) return `in ${left} ${left === 1 ? "minute" : "minutes"}`;
  const hours = Math.round(left / 60);
  return `in about ${hours} ${hours === 1 ? "hour" : "hours"}`;
}

/** Made-up customers with something for every wake-up call the trade can have. The first visit starts soon after `now`, the hour of the day. */
export function sampleVisits(trade: Trade, today: string, now = 8): Visit[] {
  const visits: Visit[] = [];
  const regular = trade.services.find((s) => s.every);
  const [first, second, third] = trade.services;
  const add = (customer: string, area: string, service: Service, day: string, hour: number, more: Partial<Visit> = {}) => {
    const advance = Math.round((service.price * trade.advance) / 100);
    visits.push({
      id: nextId(visits), customer, phone: "", area, service: service.name, ...firstFree(visits, day, hour, service.hours), hours: service.hours,
      price: service.price, advance, paid: advance, every: service.every, planUntil: "", done: false, extra: "", extraPrice: 0, ...more,
    });
  };
  const start = Math.min(Math.max(now + 1, 9), CLOSE - first.hours);
  const later = Math.max(start + first.hours + 2, 14);
  add("Meera", "Salt Lake, Sector 2", first, today, start);
  add("Imran", "New Town, Block A", second, addDays(today, later + second.hours > CLOSE ? 1 : 0), later + second.hours > CLOSE ? 14 : later);
  add("Kavita", "Ballygunge Place", third, addDays(today, 1), 10, { paid: 0 });
  add("Joseph", "Behala Chowrasta", first, addDays(today, 2), 11);
  add("Farida", "Garia Station Road", second, addDays(today, 4), 15, { paid: 0 });
  add("Suresh", "Dum Dum Park", second, addDays(today, -1), 16, { every: 0 });
  add("Anita", "Lake Gardens", second, addDays(today, -3), 11, { done: true, every: 0 });
  if (regular) {
    add("Rahul", "Jadavpur, 8B", regular, addMonths(today, -regular.every), 10, { done: true, paid: regular.price });
    add("Deepa", "Kasba, Bosepukur", regular, addDays(addMonths(today, -regular.every), 4), 12, { done: true, paid: regular.price });
  }
  if (regular && regular.every < 12) {
    const yearly = regular.price * planVisits(regular);
    add("Vivek", "Alipore Road", regular, addDays(today, -20), 13, { done: true, price: yearly, paid: yearly, planUntil: addDays(today, 9) });
  }
  return visits;
}
