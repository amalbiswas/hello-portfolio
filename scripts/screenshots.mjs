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
  "quote-engine": ["", "2. Live Preview"],
  "order-desk": ["#buyer/ORD-1042"],
  "ca-doc-bot": ["#upload", "Purchase Bills"],
  "clinic-desk": ["#book", "Teeth Cleaning"],
  "gym-desk": ["", "Member"],
  "garage-desk": ["#customer/2"],
  "fleet-pod": ["#driver/3"],
  "visit-rooster": ["#customer/1", "AC technician"],
  "my-tuition-batches": ["#parent/1"],
  "property-bingo": ["#view/1"],
  "dues-diplomat": ["#claim/1"],
};
// Buttons to press before the owner's own pictures.
const OWNER = { "visit-rooster": ["AC technician"] };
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

async function shoot(path, [width, height, deviceScaleFactor], presses = []) {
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
    await run(`[...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(${JSON.stringify(label)})).click()`);
    await pause(400);
  }
  // Leave out the website's own bar, the demo notice and the development badge.
  await run(`document.querySelector("nav[aria-label=Portfolio]")?.remove(); document.querySelector(".masthead + div")?.remove(); document.querySelector("nextjs-portal")?.remove(); scrollTo(0, 0); document.fonts.ready.then(() => 1)`);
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
      shoot(`/demos/${slug}`, LAPTOP, OWNER[slug]), shoot(`/demos/${slug}`, PHONE, OWNER[slug]), shoot(`/demos/${slug}${hash}`, PHONE, presses),
    ]);
    await Promise.all([
      sharp(laptop).webp({ quality: 82 }).toFile(join(folder, "laptop.webp")),
      sharp(phone).webp({ quality: 82 }).toFile(join(folder, "phone.webp")),
      sharp(customer).webp({ quality: 82 }).toFile(join(folder, "customer.webp")),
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
