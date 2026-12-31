import { Camera, CircleAlert, CircleCheck, LoaderCircle, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { todayInIndia } from "@/shared/format";
import { shrink, tilted } from "@/shared/photo";
import { doubtsOf, fromReadings, newBill, type Bill } from "./bills";
import { BILLS, FILINGS, MAX_BILLS, MAX_PHOTO } from "./config";
import { fileSize, missingDocs, periodLabel, type Client, type Upload } from "./logic";
import { drawBill, SAMPLES } from "./samples";
import { billsOf, changeBill, changeClient } from "./store";

type Picked = { name: string; size: number; /** Where the photo can be loaded from. */ url?: string };

/** What the client is told about a bill that was read. */
function advice(bill: Bill, client: Client, clients: Client[]): string[] {
  if (bill.state !== "read") return [];
  return doubtsOf(bill, client, billsOf(clients, client.gstin), todayInIndia()).flatMap((d) => d.ask || []);
}

/** The page the client opens from the reminder. */
export function Portal({ client, clients, firm, showToast }: { client: Client; clients: Client[]; firm: Brand; showToast: (text: string) => void }) {
  const docs = FILINGS[client.filing];
  const missing = missingDocs(client);
  const [picked, setPicked] = useState(missing[0] ?? docs[0]);
  const [reading, setReading] = useState<string[]>([]);
  const forBills = picked === BILLS;

  async function read(id: string, photo: string) {
    setReading((ids) => [...ids, id]);
    try {
      const response = await fetch("/api/bills", { method: "POST", body: JSON.stringify({ photos: [photo, await tilted(photo)] }) });
      if (response.ok) changeBill(id, { ...fromReadings(await response.json()), state: "read" });
    } catch {
      // The photo is saved, so the staff type it in.
    } finally {
      setReading((ids) => ids.filter((i) => i !== id));
    }
  }

  /** `instead` is the bill that a new photo replaces. */
  async function add(files: Picked[], doc: string, instead?: string) {
    if (files.length === 0) return showToast("Please choose a photo or a PDF.");
    const room = MAX_BILLS - clients.flatMap((c) => c.uploads.filter((u) => u.bill && u.bill.id !== instead)).length;
    if (doc === BILLS && files.filter((f) => f.url).length > room) return showToast(`This demo keeps up to ${MAX_BILLS} bill photos. Remove some first.`);

    const uploads: Upload[] = [];
    for (const { name, size, url } of files) {
      const upload = { doc, file: name, size, at: new Date().toISOString() };
      if (doc !== BILLS || !url) uploads.push(upload);
      else {
        try {
          uploads.push({ ...upload, bill: newBill(crypto.randomUUID(), await shrink(url, MAX_PHOTO)) });
        } catch {
          showToast(`${name} couldn't be opened as a photo.`);
        }
      }
    }
    if (uploads.length === 0) return;
    changeClient(client.id, (c) => ({ ...c, uploads: [...c.uploads.filter((u) => !instead || u.bill?.id !== instead), ...uploads] }));
    showToast(`${doc} received`);
    // Purchase bills come many at a time, so the page stays there.
    if (doc !== BILLS) setPicked(missingDocs({ ...client, uploads: [...client.uploads, ...uploads] })[0] ?? doc);
    for (const { bill } of uploads) if (bill) await read(bill.id, bill.photo);
  }

  async function addFiles(list: FileList | null, doc: string, instead?: string) {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/") || f.type === "application/pdf")
      .map((f) => ({ name: f.name, size: f.size, url: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined }));
    await add(files, doc, instead);
    for (const { url } of files) if (url) URL.revokeObjectURL(url);
  }

  return (
    <div className="card mx-auto max-w-xl p-5 sm:p-8">
      <p className="flex items-center gap-2 border-b border-line pb-4 text-sm font-semibold text-brand">
        <ShieldCheck aria-hidden className="size-5" />{firm.companyName}, Chartered Accountants
      </p>
      <h1 className="mt-4 text-3xl leading-tight">
        Hi {client.name}, please upload your {periodLabel(client.period)} {client.filing === "ITR" ? "tax papers" : "GST bills"}.
      </h1>
      <p className="mt-1 text-quiet">
        {missing.length ? `Still needed: ${missing.join(", ")}.` : "We have everything we need. Thank you."}
      </p>

      <div role="group" aria-label="What are you uploading?" className="mt-4 flex flex-wrap gap-2">
        {docs.map((doc) => (
          <button
            key={doc} type="button" aria-pressed={picked === doc} onClick={() => setPicked(doc)}
            className="btn rounded-full border-edge bg-surface px-3 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
          >
            {!missing.includes(doc) && <CircleCheck aria-label="Received" className="size-4" />}{doc}
          </button>
        ))}
      </div>

      <label className="mt-4 grid min-h-40 cursor-pointer place-content-center justify-items-center gap-2 rounded-(--radius) border-2 border-dashed border-brand bg-brand/5 p-4 text-center font-bold text-brand hover:bg-brand/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
        <Camera aria-hidden className="size-8" />
        Tap to Snap Photo or Choose PDF
        <span className="text-sm font-medium text-quiet">{forBills ? "One photo for each bill" : `For ${picked}`}</span>
        <input
          type="file" accept="image/*,application/pdf" multiple className="sr-only"
          onChange={(e) => {
            void addFiles(e.target.files, picked);
            e.target.value = "";
          }}
        />
      </label>

      {forBills ? (
        <>
          <p className="mt-4 text-sm font-semibold">Or send a sample</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SAMPLES.map(({ label, sample }) => (
              <button
                key={label} type="button" className="btn btn-outline px-2"
                onClick={() => void add([{ name: `${label.toLowerCase().replace(/[^a-z]+/g, "-")}.jpg`, size: 96_000, url: drawBill(sample, client).photo }], BILLS)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-quiet">Cloudflare&apos;s AI reads each photo to check that it&apos;s clear, so please don&apos;t send a real bill. This demo keeps the photos in your browser only. PDFs aren&apos;t read.</p>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => void add([{ name: `sample-${picked.toLowerCase().replace(/ /g, "-")}.pdf`, size: 212_000 }], picked)}>
            Use a sample file instead
          </button>
          <p className="mt-2 text-sm text-quiet">In this demo, these files never leave your device. Only the name, size and time are noted.</p>
        </>
      )}

      {client.uploads.length > 0 && (
        <ul aria-label="Uploaded files" aria-live="polite" className="mt-5 space-y-2">
          {client.uploads.map((upload, i) => {
            const { bill } = upload;
            const busy = !!bill && reading.includes(bill.id);
            const asks = bill && !busy ? advice(bill, client, clients) : [];
            return (
              <li key={bill?.id ?? i} className={`rounded-(--control-radius) border py-1 pl-3 ${asks.length ? "border-amber-300 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
                <div className="flex items-center gap-3">
                  {busy ? <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin text-quiet" />
                    : asks.length ? <CircleAlert aria-hidden className="size-5 shrink-0 text-amber-800" />
                    : <CircleCheck aria-hidden className="size-5 shrink-0 text-emerald-700" />}
                  <span className="min-w-0 flex-1 py-1.5 text-sm">
                    <strong className="block truncate font-semibold">{upload.file}</strong>
                    <span className="text-quiet">
                      {upload.doc}, {fileSize(upload.size)}, {new Date(upload.at).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" })}
                    </span>
                  </span>
                  {bill?.state === "approved" ? <span className="px-3 text-sm font-semibold text-emerald-800">Approved</span> : (
                    <button
                      type="button" aria-label={`Remove ${upload.file}`} className="btn px-3 text-late hover:bg-late/10"
                      onClick={() => changeClient(client.id, (c) => ({ ...c, uploads: c.uploads.filter((u, n) => (bill ? u.bill?.id !== bill.id : n !== i)) }))}
                    >
                      Remove
                    </button>
                  )}
                </div>
                {busy && <p className="pr-3 pb-2 text-sm">Checking that the photo is clear…</p>}
                {bill && !busy && bill.state === "unread" && <p className="pr-3 pb-2 text-sm">Received. {firm.companyName} will read this one.</p>}
                {bill && asks.length > 0 && (
                  <div className="pr-3 pb-2 text-sm">
                    <p>Received, but {asks.join("; ")}.</p>
                    <label className="btn btn-outline mt-2 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                      <Camera aria-hidden className="size-4" />Send another photo instead
                      <input
                        type="file" accept="image/*" className="sr-only" aria-label={`Send another photo instead of ${upload.file}`}
                        onChange={(e) => {
                          void addFiles(e.target.files, BILLS, bill.id);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
