import assert from "node:assert/strict";
import { test } from "node:test";
import { inr } from "./format.ts";
import { parseAs } from "./localStore.ts";
import { indianMobile } from "./whatsapp.ts";

test("rupees use Indian grouping", () => {
  assert.equal(inr(125000), "₹1,25,000");
  assert.equal(inr(1234.5), "₹1,234.50");
});

test("mobile numbers get the country code, and bad ones are rejected", () => {
  for (const raw of ["98765 43210", "+91 98765-43210", "09876543210"]) assert.equal(indianMobile(raw), "919876543210");
  for (const raw of ["", "12345", "1234567890", "98765432101"]) assert.equal(indianMobile(raw), "");
});

test("damaged saved data is rejected", () => {
  const parse = parseAs<{ list: { n: number }[] }>({ list: [{ n: "number" }] });
  assert.deepEqual(parse('{"list":[{"n":1}]}'), { list: [{ n: 1 }] });
  for (const raw of [null, "{", "[]", '{"list":[{"n":"1"}]}', '{"list":[null]}']) assert.equal(parse(raw), null);
});
