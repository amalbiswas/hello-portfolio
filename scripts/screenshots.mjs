// Retakes the product pictures in public/shots from the running demos.
// Start the site with `npm run dev`, then run `npm run screenshots`. Needs Google Chrome.
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const SITE = process.env.SITE ?? "http://localhost:3000";
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const LAPTOP = [1280, 800, 1.5];
const PHONE = [390, 780, 2];

// Each customer view: the part of the address after the demo, then the buttons to press.
const CUSTOMER = {
  "quote-engine": ["#send"],
  "order-desk": ["#buyer/ORD-1042"],
  "ca-doc-bot": ["#upload", "Purchase Bills"],
  "clinic-desk": ["#book", "Teeth Cleaning"],
  "gym-desk": ["#member"],
  "garage-desk": ["#customer/2"],
  "fleet-pod": ["#driver/3"],
  "visit-rooster": ["#customer/1"],
  "my-tuition-batches": ["#parent/1"],
  "property-bingo": ["#view/1"],
  "dues-diplomat": ["#claim/1"],
  "bistro-beep": ["#customer/1", "Add", "Add"],
  "lobby-hello": ["#resident/book", "7:00 PM"],
};
// The three steps on each app's page: the address, the buttons to press, then words to bring to the top.
const STEPS = {
  "quote-engine": [["", ["Paste an enquiry", "Use a sample"]], [""], ["#send"]],
  "order-desk": [["#new"], ["#order/ORD-1042", [], "Papers for this dispatch"], ["#papers"]],
  "ca-doc-bot": [[""], ["#upload"], ["#bills", ["Sharma Engineering"]]],
  "clinic-desk": [["#times"], ["#reminders"], ["#queue"]],
  "gym-desk": [[""], ["#payments"], ["#slots"]],
  "garage-desk": [["#job/1", [], "Condition at check-in"], ["#customer/2", ["Do it"]], ["#job/4"]],
  "fleet-pod": [["#trip/3"], ["#driver/3", ["Use a sample slip"]], ["#trip/2"]],
  "visit-rooster": [["#trades"], ["#visit/2"], ["#calls"]],
  "my-tuition-batches": [["", ["2Bhavna"]], ["#test/3"], ["#parents"]],
  "property-bingo": [["", ["New", "Use a sample"]], ["", ["Compare 3"], "Comparing 3"], ["#customer/2", [], "Site visits"]],
  "dues-diplomat": [[""], ["#today/1", [], "What was said"], ["#today/1", [], "Next message to"]],
  "bistro-beep": [["#table/4"], ["#kitchen"], ["#table/2", [], "Bill"]],
  "lobby-hello": [["#resident/book", [], "Community hall, "], ["#approvals"], ["#calendar", [], "January"]],
};
// How far down the phone screen each app's main object starts, for its picture on the main page.
const TILE = { "quote-engine": 232, "order-desk": 145, "ca-doc-bot": 280, "clinic-desk": 62, "gym-desk": 200, "garage-desk": 119, "fleet-pod": 66, "visit-rooster": 228, "my-tuition-batches": 125, "property-bingo": 271, "dues-diplomat": 66, "bistro-beep": 176, "lobby-hello": 62 };
/** Under the app's own bar, and above its bottom menu. */
const STEP_CROP = { left: 0, top: 57 * 2, width: 390 * 2, height: 440 * 2 };
// `npm run screenshots visit-rooster` retakes one app only.
const ONLY = process.argv.slice(2);

const profile = await mkdtemp(join(tmpdir(), "shots-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--hide-scrollbars", "about:blank"]);
const address = await new Promise((resolve, reject) => {
  chrome.on("error", reject);
  chrome.stderr.on("data", (text) => { const found = /ws:\/\/\S+/.exec(text); if (found) resolve(found[0]); });
});
const socket = new WebSocket(address);
await new Promise((resolve) => { socket.onopen = resolve; });
let last = 0;
const waiting = new Map();
socket.onmessage = ({ data }) => {
  const { id, result, error } = JSON.parse(data);
  if (!id) return;
  const { resolve, reject } = waiting.get(id);
  waiting.delete(id);
  if (error) reject(new Error(error.message)); else resolve(result);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  waiting.set(++last, { resolve, reject });
  socket.send(JSON.stringify({ id: last, method, params, sessionId }));
});
// The page's clock starts at 10:35 this morning in India, so the pictures don't depend on when they are taken.
const morning = Date.parse(`${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}T10:35:00+05:30`);
const CLOCK = `{ const Real = Date, ahead = ${morning} - Real.now(); Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + ahead); } static now() { return Real.now() + ahead; } }; }`;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function shoot(path, [width, height, deviceScaleFactor], presses = [], top = "") {
  // A context of its own, so every picture starts from fresh sample data.
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const run = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true }, sessionId);
    if (exceptionDetails) throw new Error(`${path}: ${exceptionDetails.exception?.description}`);
    return result.value;
  };
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: width < 600 }, sessionId);
  await send("Page.enable", {}, sessionId);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: CLOCK }, sessionId);
  await send("Page.navigate", { url: SITE + path }, sessionId);
  for (let tries = 0; !(await run("!!document.querySelector('.trade h1')").catch(() => false)); tries++) {
    if (tries > 100) throw new Error(`${path} didn't open`);
    await pause(200);
  }
  await pause(800);
  for (const label of presses) {
    await run(`[...document.querySelectorAll("button, main a")].find((b) => b.textContent.trim().startsWith(${JSON.stringify(label)})).click()`);
    await pause(400);
  }
  // Leave out the development badge.
  await run(`document.querySelector("nextjs-portal")?.remove(); document.activeElement.blur(); scrollTo(0, 0); document.fonts.ready.then(() => 1)`);
  if (top) await run(`scrollTo({ top: [...document.querySelectorAll("main *")].findLast((e) => e.textContent.trim().startsWith(${JSON.stringify(top)})).getBoundingClientRect().top - 72, behavior: "instant" })`);
  await pause(300);
  const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
  await send("Target.disposeBrowserContext", { browserContextId });
  return Buffer.from(data, "base64");
}

try {
  const apps = Object.entries(CUSTOMER).filter(([slug]) => !ONLY.length || ONLY.includes(slug));
  const take = async ([slug, [hash, ...presses]]) => {
    const folder = join("public/shots", slug);
    await mkdir(folder, { recursive: true });
    const [laptop, phone, customer] = await Promise.all([
      shoot(`/demos/${slug}`, LAPTOP), shoot(`/demos/${slug}`, PHONE), shoot(`/demos/${slug}${hash}`, PHONE, presses),
    ]);
    const steps = await Promise.all(STEPS[slug].map(([to, press, top]) => shoot(`/demos/${slug}${to}`, PHONE, press, top)));
    await Promise.all([
      sharp(laptop).webp({ quality: 82 }).toFile(join(folder, "laptop.webp")),
      sharp(phone).webp({ quality: 82 }).toFile(join(folder, "phone.webp")),
      sharp(customer).webp({ quality: 82 }).toFile(join(folder, "customer.webp")),
      sharp(phone).extract({ left: 0, top: TILE[slug] * 2, width: 390 * 2, height: 260 * 2 }).webp({ quality: 82 }).toFile(join(folder, "tile.webp")),
      ...steps.map((step, i) => sharp(step).extract(STEP_CROP).webp({ quality: 80 }).toFile(join(folder, `step-${i + 1}.webp`))),
      sharp(laptop).resize(1200, 630, { position: "top" }).jpeg({ quality: 80 }).toFile(join(folder, "share.jpg")),
    ]);
    console.log(slug);
  };
  // Two apps at a time keeps the computer responsive.
  while (apps.length) await Promise.all(apps.splice(0, 2).map(take));
} finally {
  chrome.kill();
  await new Promise((resolve) => chrome.once("exit", resolve));
  await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
