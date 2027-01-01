import assert from "node:assert/strict";
import { test } from "node:test";
import { demos, INDUSTRIES } from "../demos/registry.ts";
import { findApps, suggest } from "./search.ts";

const slugs = (typed: string) => findApps(typed).map((d) => d.slug);

test("every industry has an app", () => {
  for (const industry of INDUSTRIES) assert.ok(demos.some((d) => d.industries.includes(industry)), industry);
});
test("apps are found by business, by problem and by a whole sentence", () => {
  assert.deepEqual(slugs("plumber"), ["visit-rooster"]);
  assert.ok(slugs("My customers pay late").includes("dues-diplomat"));
  assert.equal(slugs("").length, demos.length);
  assert.deepEqual(slugs("xyzxyz"), []);
});
test("a short word doesn't match the middle of another", () => assert.ok(!slugs("ca").includes("quote-engine")));
test("suggestions start with problems, then follow what is typed", () => {
  assert.ok(suggest("").length === 6 && suggest("").every((s) => s.kind === "Problem"));
  assert.ok(suggest("gym").some((s) => s.kind === "Industry" && s.industry === "Gyms and fitness"));
  assert.ok(suggest("dentist").some((s) => s.kind === "Problem"));
  assert.deepEqual(suggest("xyzxyz"), []);
});
test("every suggested problem finds an app", () => {
  for (const s of demos.flatMap((d) => [...d.needs, ...d.change.map((c) => c.now)])) assert.ok(findApps(s).length, s);
  for (const d of demos) for (const c of d.change) assert.ok(findApps(c.now).includes(d), c.now);
});
