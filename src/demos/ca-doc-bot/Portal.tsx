import { CalendarClock, Camera, CircleAlert, CircleCheck, FileText, LoaderCircle, Upload } from "lucide-react";
import { useState } from "react";
import type { Brand } from "@/shared/brand";
import { formatDate, todayInIndia } from "@/shared/format";
import { shrink, tilted } from "@/shared/photo";
import { doubtsOf, fromReadings, newBill, type Bill } from "./bills";
import { BILLS, FILINGS, MAX_BILLS, MAX_PHOTO } from "./config";
import { dueDate, fileSize, missingDocs, periodLabel, type Client, type Upload as Sent } from "./logic";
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
  const [reading, setReading] = useState<string[]>([]);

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

    const uploads: Sent[] = [];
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
    for (const { bill } of uploads) if (bill) await read(bill.id, bill.photo);
  }

  async function addFiles(list: FileList | null, doc: string, instead?: string) {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/") || f.type === "application/pdf")
      .map((f) => ({ name: f.name, size: f.size, url: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined }));
    await add(files, doc, instead);
    for (const { url } of files) if (url) URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl leading-tight lg:text-3xl">{client.name}, your {periodLabel(client.period)} {client.filing === "ITR" ? "tax papers" : "GST papers"}</h1>
      <p role="status" className="note mt-3 flex items-center gap-3 p-3 leading-snug font-semibold">
        {missing.length ? <><CalendarClock aria-hidden className="size-6 shrink-0" />{missing.length} of {docs.length} still needed. {client.filing} is due on {formatDate(dueDate(client.filing, client.period))}.</> : <><CircleCheck aria-hidden className="size-6 shrink-0 text-good" />Everything is in. Thank you.</>}
      </p>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {docs.map((doc) => {
          const files = client.uploads.filter((u) => u.doc === doc);
          const forBills = doc === BILLS;
          return (
            <section key={doc} aria-label={doc} className="card p-4">
              <div className="flex items-start gap-3">
                <FileText aria-hidden className={`size-9 shrink-0 ${files.length ? "text-good" : "text-late"}`} />
                <div><h2 className="title text-lg leading-tight">{doc}</h2><p className={`font-semibold ${files.length ? "text-good" : "text-late"}`}>{files.length ? `${files.length} sent` : "Still needed"}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className={`btn cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${files.length && !forBills ? "btn-outline" : "btn-primary"}`}>
                  {forBills ? <Camera aria-hidden className="size-4" /> : <Upload aria-hidden className="size-4" />}{forBills ? "Scan paper bills" : files.length ? "Send another" : "Choose a file"}<span className="sr-only"> for {doc}</span>
                  <input
                    type="file" accept="image/*,application/pdf" multiple className="sr-only"
                    onChange={(e) => {
                      void addFiles(e.target.files, doc);
                      e.target.value = "";
                    }}
                  />
                </label>
                {!forBills && files.length === 0 && <button type="button" className="btn btn-outline" onClick={() => void add([{ name: `sample-${doc.toLowerCase().replace(/ /g, "-")}.pdf`, size: 212_000 }], doc)}>Use a sample</button>}
              </div>
              {forBills && (
                <>
                  <p className="mt-3 text-sm font-semibold">Or send a sample</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {SAMPLES.map(({ label, sample }) => (
                      <button
                        key={label} type="button" className="btn btn-outline px-2"
                        onClick={() => void add([{ name: `${label.toLowerCase().replace(/[^a-z]+/g, "-")}.jpg`, size: 96_000, url: drawBill(sample, client).photo }], BILLS)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {files.length > 0 && <ul aria-label={`Files sent for ${doc}`} aria-live="polite" className="mt-3 space-y-2">{files.map(file)}</ul>}
            </section>
          );
        })}
      </div>
      <p className="mt-4 max-w-prose bg-canvas text-sm text-quiet">{docs.includes(BILLS) && "Cloudflare's AI reads each bill photo to check that it's clear, so please don't send a real bill. PDFs aren't read. "}This demo keeps files in your browser only.</p>
    </div>
  );

  function file(upload: Sent, i: number) {
    const { bill } = upload;
    const busy = !!bill && reading.includes(bill.id);
    const asks = bill && !busy ? advice(bill, client, clients) : [];
    return (
      <li key={bill?.id ?? i} className={`rounded-(--control-radius) border py-1 pl-3 ${asks.length ? "border-warn/40 bg-warn/10" : "border-good/30 bg-good/5"}`}>
                <div className="flex items-center gap-3">
                  {busy ? <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin text-quiet" />
                    : asks.length ? <CircleAlert aria-hidden className="size-5 shrink-0 text-warn" />
                    : <CircleCheck aria-hidden className="size-5 shrink-0 text-good" />}
                  <span className="min-w-0 flex-1 py-1.5 text-sm">
                    <strong className="block truncate font-semibold">{upload.file}</strong>
                    <span className="text-quiet">
                      {fileSize(upload.size)}, {new Date(upload.at).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" })}
                    </span>
                  </span>
                  {bill?.state === "approved" ? <span className="px-3 text-sm font-semibold text-good">Approved</span> : (
                    <button
                      type="button" aria-label={`Remove ${upload.file}`} className="btn px-3 text-late hover:bg-late/10"
                      onClick={() => changeClient(client.id, (c) => ({ ...c, uploads: c.uploads.filter((u) => (bill ? u.bill?.id !== bill.id : u !== upload)) }))}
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
  }
}
