import { addDays, formatDate, formatTime, inr } from "../../shared/format.ts";
import { ANSWERS, KINDS, LINK_HOURS, RULES } from "./config.ts";

export type Deal = "Rent" | "Sale";
export type Kind = (typeof KINDS)[number];
export type Answer = (typeof ANSWERS)[number];
/** Empty lists, zero and "" mean the customer didn't say. */
export type Needs = { deal: Deal; kind: Kind | ""; bhk: number[]; sqft: number; areas: string[]; budget: number; must: string[] };
export type Visit = { id: number; placeId: number; date: string; time: string; outcome: Answer | "" };
export type Customer = {
  id: number; name: string; phone: string; note: string; needs: Needs; answers: Record<string, Answer>; ignored: string[];
  links: { token: string; sharedAt: string }[]; visits: Visit[]; done: boolean;
  /** The message they sent, when it was pasted in. */
  words?: string;
};
export type Place = {
  id: number; title: string; deal: Deal; kind: Kind; bhk: number; sqft: number; area: string; price: number; features: string[]; photo: string;
  owner: string; ownerPhone: string; address: string; confirmedOn: string; open: boolean;
};
export type Due = { id: number; from: "Owner" | "Customer"; name: string; phone: string; place: string; amount: number; due: string; paid: boolean };
export type Desk = { customers: Customer[]; places: Place[]; dues: Due[] };
export type Cell = { label: string; ok: boolean };
export type Match = { place: Place; cells: Cell[]; ticks: number };
/** All that a customer is ever sent about a place. */
export type SharedPlace = { id: number; title: string; area: string; price: string; details: string; misses: string; photo: string };

export const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((item) => item.id)) + 1;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Lakh and crore when they are exact to two decimals, otherwise every digit. */
export function money(amount: number): string {
  for (const [size, word] of [[10_000_000, "crore"], [100_000, "lakh"]] as const) {
    const short = amount / size;
    if (short >= 1 && Math.abs(short * 100 - Math.round(short * 100)) < 1e-6) return `₹${Number(short.toFixed(2))} ${word}`;
  }
  return inr(amount);
}
export const priceOf = (place: Pick<Place, "deal" | "price">) => money(place.price) + (place.deal === "Rent" ? " a month" : "");
export const sizeOf = (place: Pick<Place, "bhk" | "kind" | "sqft">) =>
  `${place.bhk ? `${place.bhk} BHK ` : ""}${place.bhk ? place.kind.toLowerCase() : place.kind}, ${place.sqft.toLocaleString("en-IN")} sq ft`;

const plain = (text: string) => ` ${(text.toLowerCase().match(/[\p{L}\p{M}\d]+/gu) ?? []).join(" ")} `;
/** By name only, not by distance. "Salt Lake" and "Salt Lake Sector 2" are the same area. */
export const sameArea = (a: string, b: string) => plain(a).trim() !== "" && plain(b).trim() !== "" && (plain(a).includes(plain(b)) || plain(b).includes(plain(a)));

const HOMES = ["Flat", "House"];

/** One cell for each need, or null when the place shouldn't be offered at all. */
export function matchPlace(needs: Needs, place: Place): Match | null {
  if (!place.open || place.deal !== needs.deal) return null;
  // Someone who wants a flat may take a house, but never a shop.
  if (needs.kind && needs.kind !== place.kind && !(HOMES.includes(needs.kind) && HOMES.includes(place.kind))) return null;
  const over = needs.budget ? place.price - needs.budget : 0;
  if (over > needs.budget * RULES.over) return null;
  const cells: Cell[] = [{ label: needs.deal, ok: true }];
  if (needs.kind) cells.push({ label: place.kind, ok: place.kind === needs.kind });
  if (needs.bhk.length) cells.push({ label: place.bhk ? `${place.bhk} BHK` : "No BHK", ok: needs.bhk.includes(place.bhk) });
  if (needs.sqft) cells.push({ label: `${place.sqft.toLocaleString("en-IN")} sq ft`, ok: place.sqft >= needs.sqft });
  if (needs.areas.length) cells.push({ label: place.area, ok: needs.areas.some((area) => sameArea(area, place.area)) });
  if (needs.budget) cells.push({ label: over > 0 ? `${money(over)} over budget` : "In budget", ok: over <= 0 });
  for (const feature of needs.must) { const ok = place.features.includes(feature); cells.push({ label: ok ? feature : `No ${feature[0].toLowerCase()}${feature.slice(1)}`, ok }); }
  return { place, cells, ticks: cells.filter((c) => c.ok).length };
}

const refused = (customer: Customer, place: Place) => (customer.answers[place.id] ?? "Liked") !== "Liked";

/** Most ticks first, then the place its owner confirmed last. Places the customer refused go to the end. */
export function matchesFor(customer: Customer, places: Place[]): Match[] {
  return places
    .flatMap((place) => matchPlace(customer.needs, place) ?? [])
    .toSorted((a, b) => Number(refused(customer, a.place)) - Number(refused(customer, b.place)) || b.ticks - a.ticks || b.place.confirmedOn.localeCompare(a.place.confirmedOn) || a.place.id - b.place.id);
}

/** Customers this place suits, with at most one cross and no refusal. */
export function customersFor(place: Place, customers: Customer[]): { customer: Customer; match: Match }[] {
  return customers
    .filter((c) => !c.done && !refused(c, place))
    .flatMap((customer) => { const match = matchPlace(customer.needs, place); return match && match.cells.length - match.ticks <= 1 ? [{ customer, match }] : []; })
    .toSorted((a, b) => (a.match.cells.length - a.match.ticks) - (b.match.cells.length - b.match.ticks) || b.match.ticks - a.match.ticks);
}

/** What the customer's own answers say about the search. The broker decides whether to use it. */
export function suggestions(customer: Customer, places: Place[]): { text: string; needs: Needs }[] {
  const { needs, answers } = customer;
  const said = (answer: Answer) => places.filter((p) => answers[p.id] === answer && p.deal === needs.deal);
  const found: { text: string; needs: Needs }[] = [];
  const costly = said("Too costly").map((p) => p.price);
  if (costly.length) {
    const step = needs.deal === "Rent" ? 500 : 100_000;
    const budget = Math.floor((Math.min(...costly) * 0.9) / step) * step;
    if (budget > 0 && (!needs.budget || budget < needs.budget)) found.push({ text: `Lower the budget to ${money(budget)}`, needs: { ...needs, budget } });
  }
  const small = said("Too small");
  const bhk = Math.max(0, ...small.map((p) => p.bhk));
  if (bhk && (!needs.bhk.length || Math.min(...needs.bhk) <= bhk)) found.push({ text: `Look for ${bhk + 1} BHK or more`, needs: { ...needs, bhk: [bhk + 1, bhk + 2] } });
  const sqft = Math.max(0, ...small.filter((p) => !p.bhk).map((p) => p.sqft));
  if (sqft && needs.sqft <= sqft) { const more = (Math.floor(sqft / 100) + 1) * 100; found.push({ text: `Look for ${more.toLocaleString("en-IN")} sq ft or more`, needs: { ...needs, sqft: more } }); }
  const wrong = said("Wrong area").map((p) => p.area);
  const left = needs.areas.filter((area) => !wrong.some((w) => sameArea(area, w)));
  if (left.length && left.length < needs.areas.length) found.push({ text: `Look only in ${left.join(" and ")}`, needs: { ...needs, areas: left } });
  return found.filter((s) => !customer.ignored.includes(s.text));
}

export const isStale = (place: Place, today: string) => place.open && daysBetween(place.confirmedOn, today) >= RULES.stale;

export type Todo =
  | { kind: "visit"; customer: Customer; visit: Visit; place: Place; late: boolean }
  | { kind: "liked"; customer: Customer; place: Place }
  | { kind: "due"; due: Due }
  | { kind: "stale"; place: Place; days: number };

export function todos({ customers, places, dues }: Desk, today: string): Todo[] {
  const active = customers.filter((c) => !c.done);
  const byId = (id: number) => places.find((p) => p.id === id);
  return [
    ...active.flatMap((customer) => customer.visits.filter((v) => !v.outcome && v.date <= today).map((visit) => ({ customer, visit })))
      .toSorted((a, b) => (a.visit.date + a.visit.time).localeCompare(b.visit.date + b.visit.time))
      .flatMap(({ customer, visit }): Todo[] => { const place = byId(visit.placeId); return place ? [{ kind: "visit", customer, visit, place, late: visit.date < today }] : []; }),
    ...active.flatMap((customer) => places.filter((p) => p.open && customer.answers[p.id] === "Liked" && !customer.visits.some((v) => v.placeId === p.id)).map((place): Todo => ({ kind: "liked", customer, place }))),
    ...dues.filter((d) => !d.paid && d.due <= today).toSorted((a, b) => a.due.localeCompare(b.due)).map((due): Todo => ({ kind: "due", due })),
    ...places.filter((p) => isStale(p, today)).toSorted((a, b) => a.confirmedOn.localeCompare(b.confirmedOn)).map((place): Todo => ({ kind: "stale", place, days: daysBetween(place.confirmedOn, today) })),
  ];
}

/** The usual brokerage, only as a starting figure: a month's rent, or 1% of the price. */
export const usualBrokerage = (place: Place) => Math.round(place.deal === "Rent" ? place.price : place.price / 100);

export function closeDeal(desk: Desk, customer: Customer, place: Place, amounts: { owner: number; customer: number; due: string }): Desk {
  const first = nextId(desk.dues);
  const dues: Due[] = [
    { id: first, from: "Customer", name: customer.name, phone: customer.phone, place: place.title, amount: amounts.customer, due: amounts.due, paid: false },
    { id: first + 1, from: "Owner", name: place.owner, phone: place.ownerPhone, place: place.title, amount: amounts.owner, due: amounts.due, paid: false },
  ];
  return {
    customers: desk.customers.map((c) => (c.id === customer.id ? { ...c, done: true } : c)),
    places: desk.places.map((p) => (p.id === place.id ? { ...p, open: false } : p)),
    dues: [...desk.dues, ...dues.filter((d) => d.amount > 0)],
  };
}

export const linkOpen = (link: { sharedAt: string }, now = Date.now()) => now - Date.parse(link.sharedAt) < LINK_HOURS * 3_600_000;

/** Adds the answers that came in, by link. A later link wins, so checking again never flips an answer back. */
export function takeAnswers(customers: Customer[], came: { token: string; answers: Record<string, Answer> }[]) {
  const news: { name: string; placeId: number; answer: Answer }[] = [];
  const changed = customers.map((customer) => {
    const fresh: Record<string, Answer> = Object.assign({}, ...customer.links.map((l) => came.find((c) => c.token === l.token)?.answers));
    const different = Object.entries(fresh).filter(([id, answer]) => customer.answers[id] !== answer);
    news.push(...different.map(([id, answer]) => ({ name: customer.name, placeId: Number(id), answer })));
    return different.length ? { ...customer, answers: { ...customer.answers, ...fresh } } : customer;
  });
  return { customers: changed, news };
}

/** Leaves out the owner, the phone number and the address. */
export function forCustomer({ place, cells }: Match): SharedPlace {
  const misses = cells.filter((c) => !c.ok).map((c) => c.label);
  return {
    id: place.id, title: place.title, area: place.area, price: priceOf(place), details: [sizeOf(place), ...place.features].join(", "),
    misses: misses.length ? misses.join(", ") : "", photo: place.photo,
  };
}

export const shortlistMessage = (customer: Customer, places: SharedPlace[], link: string, firm: string) =>
  [`Hello ${customer.name}, this is ${firm}. ${places.length === 1 ? "Here is a place" : `Here are ${places.length} places`} for you:`,
    ...places.map((p, i) => `${i + 1}. ${p.title}, ${p.area}, ${p.price}`),
    ...(link ? [`See the photos and tell me which you like: ${link}`] : ["Which one do you like?"])].join("\n");

export const visitMessage = (customer: Customer, visit: Visit, place: Place, firm: string) =>
  `Hello ${customer.name}, this is ${firm}. Your visit to ${place.title}, ${place.area}, is on ${formatDate(visit.date)} at ${formatTime(visit.time)}. Please reply if you need another time.`;

export const staleMessage = (place: Place, firm: string) =>
  `Hello ${place.owner}, this is ${firm}. Is ${place.title} still available at ${priceOf(place)}? Please reply yes or no.`;

/** Made-up customers and places. */
export function sampleDesk(today: string): Desk {
  const place = (id: number, title: string, deal: Deal, kind: Kind, bhk: number, sqft: number, area: string, price: number, features: string, ago: number, owner: string): Place => ({
    id, title, deal, kind, bhk, sqft, area, price, features: features.split(", ").filter(Boolean), photo: `/homes/${id}.webp`, owner, ownerPhone: "", address: `Made-up address ${id}, ${area}`, confirmedOn: addDays(today, -ago), open: true,
  });
  const customer = (id: number, name: string, needs: Partial<Needs>, more: Partial<Customer> = {}): Customer => ({
    id, name, phone: "", note: "", needs: { deal: "Rent", kind: "Flat", bhk: [], sqft: 0, areas: [], budget: 0, must: [], ...needs }, answers: {}, ignored: [], links: [], visits: [], done: false, ...more,
  });
  return {
    places: [
      place(1, "Lake View flat", "Rent", "Flat", 2, 950, "Salt Lake", 24000, "Lift, Parking, Balcony, Security guard", 2, "Mr Dutta"),
      place(2, "Garden Court flat", "Rent", "Flat", 2, 880, "Salt Lake Sector 2", 22000, "Lift, Balcony", 5, "Mrs Bose"),
      place(3, "Park Side flat", "Rent", "Flat", 2, 1020, "Salt Lake", 27000, "Lift, Parking, Furnished, Power backup", 1, "Mr Saha"),
      place(4, "Metro Corner flat", "Rent", "Flat", 1, 520, "New Town", 14000, "Lift, Near metro, Bachelors allowed", 18, "Mr Ali"),
      place(5, "Green Lane house", "Rent", "House", 3, 1600, "New Town", 38000, "Parking, Ground floor, Pets allowed", 4, "Mrs Roy"),
      place(6, "Sunrise Tower flat", "Sale", "Flat", 3, 1350, "New Town", 7800000, "Lift, Parking, Balcony, Power backup", 3, "Mr Gupta"),
      place(7, "Station Road flat", "Sale", "Flat", 2, 860, "Garia", 4200000, "Lift, Near metro", 21, "Mrs Paul"),
      place(8, "Market Street shop", "Rent", "Shop", 0, 300, "Garia", 18000, "Ground floor", 6, "Mr Shaw"),
      place(9, "Canal Bank flat", "Sale", "Flat", 3, 1280, "New Town", 7400000, "Lift, Parking, Security guard", 7, "Mr Jain"),
    ],
    customers: [
      customer(1, "Nisha", { bhk: [2], areas: ["Salt Lake"], budget: 25000, must: ["Lift", "Parking"] }, { note: "Moving in February", words: "2 BHK on rent near Salt Lake, max 25k, need lift and parking" }),
      customer(2, "Rohan", { deal: "Sale", bhk: [3], areas: ["New Town"], budget: 7500000, must: ["Parking"] }, { words: "Looking to buy 3 bhk in New Town, 75 lakh, parking is a must", answers: { 9: "Liked", 6: "Too costly" }, visits: [{ id: 1, placeId: 9, date: today, time: "16:00", outcome: "" }] }),
      customer(3, "Imran", { bhk: [1, 2], areas: ["New Town", "Salt Lake"], budget: 15000, must: ["Bachelors allowed"] }, { words: "1 or 2 bhk for two bachelors, New Town or Salt Lake, 15k", answers: { 4: "Liked" } }),
      customer(4, "Farah", { kind: "Shop", sqft: 250, areas: ["Garia"], budget: 20000, must: ["Ground floor"] }),
      customer(5, "Tara", { deal: "Sale", bhk: [2], areas: ["Garia"], budget: 4000000, must: ["Lift", "Near metro"] }),
    ],
    dues: [
      { id: 1, from: "Customer", name: "Kabir", phone: "", place: "Hill Top flat", amount: 18000, due: addDays(today, -3), paid: false },
      { id: 2, from: "Owner", name: "Mrs Nair", phone: "", place: "Hill Top flat", amount: 18000, due: addDays(today, 6), paid: false },
      { id: 3, from: "Customer", name: "Leela", phone: "", place: "River Walk flat", amount: 52000, due: addDays(today, -12), paid: true },
    ],
  };
}
