import { demos, INDUSTRIES, type Demo, type Industry } from "../demos/registry.ts";

const SMALL = new Set("a an the my our your i we is are am be to of in on at for and or not no do don't have with it they them want need app".split(" "));
/** The words that matter. "My customers pay late" becomes customers, pay and late. */
const wordsIn = (typed: string) => { const all = typed.toLowerCase().split(/[^a-z0-9']+/).filter(Boolean); const kept = all.filter((w) => !SMALL.has(w)); return kept.length ? kept : all; };
/** How many typed words start a word of the text. "pay" finds "payments", and "ca" doesn't find "invoice" or "medical". */
const hits = (words: string[], text: string) => { const there = text.toLowerCase().split(/[^a-z0-9']+/); return words.filter((w) => there.some((t) => t.startsWith(w))).length; };

const about = (d: Demo) => [d.title, d.audience, d.pain, d.keywords, ...d.industries, ...d.jobs, ...d.needs, ...d.features.flatMap((f) => [f.title, f.text]), ...d.change.map((c) => c.now)].join(" ");

/** The apps with more than half of the typed words, best first. */
export function findApps(typed: string): Demo[] {
  const words = wordsIn(typed);
  if (!words.length) return demos;
  return demos.map((app) => ({ app, count: hits(words, about(app)) })).filter((f) => f.count * 2 > words.length).toSorted((a, b) => b.count - a.count).map((f) => f.app);
}

export type Suggestion = { text: string } & ({ kind: "Problem" } | { kind: "Industry"; industry: Industry } | { kind: "App"; slug: string });

const needs = [...new Set(demos.flatMap((d) => d.needs))];
const problem = (text: string): Suggestion => ({ kind: "Problem", text });
/** Common problems before anything is typed, then whatever fits the words best. */
export function suggest(typed: string): Suggestion[] {
  const words = wordsIn(typed);
  if (!words.length) return needs.slice(0, 6).map(problem);
  const direct = [
    ...INDUSTRIES.map((industry): Suggestion => ({ kind: "Industry", text: industry, industry })),
    ...needs.map(problem),
    ...demos.flatMap((d) => d.change.map((c) => problem(c.now))),
    ...demos.map((d): Suggestion => ({ kind: "App", text: d.title, slug: d.slug })),
  ].map((s) => ({ s, count: hits(words, s.text) })).filter((x) => x.count * 2 >= words.length && x.count).toSorted((a, b) => b.count - a.count).map((x) => x.s);
  // "plumber" is in no problem's own words, so the apps that know the word bring their problems.
  const problems = !direct.some((s) => s.kind === "Problem");
  const related = findApps(typed).slice(0, 3).flatMap((d): Suggestion[] => [{ kind: "App", text: d.title, slug: d.slug }, ...(problems ? d.change.slice(0, 2).map((c) => problem(c.now)) : [])]);
  return [...direct, ...related].filter((s, i, all) => all.findIndex((o) => o.text === s.text) === i).slice(0, 7);
}
