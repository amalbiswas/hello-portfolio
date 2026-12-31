"use client";

import { Camera, TriangleAlert } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { todayInIndia } from "@/shared/format";
import { shrink } from "@/shared/photo";
import { Modal, Segmented } from "@/shared/ui/kit";
import { indianMobile } from "@/shared/whatsapp";
import { FEATURES, KINDS, MAX_PHOTO, MAX_PRICE } from "./config";
import { money, nextId, type Customer, type Deal, type Kind, type Place } from "./logic";
import { NO_NEEDS, type Draft } from "./needs";
import { Chips } from "./parts";
import { edit, store } from "./store";

const FILLED = { required: true, pattern: ".*\\S.*", title: "Please fill this in" };

function Phone({ name, label, value }: { name: string; label: string; value: string }) {
  return <label className="label">{label}<input className="field" name={name} type="tel" inputMode="tel" maxLength={16} defaultValue={value} onChange={(e) => e.target.setCustomValidity(e.target.value.trim() && !indianMobile(e.target.value) ? "Enter a 10-digit mobile number, or leave this empty." : "")} /></label>;
}

function Amount({ name, label, value, required }: { name: string; label: string; value: number; required?: boolean }) {
  const [amount, setAmount] = useState(value ? String(value) : "");
  return <label className="label">{label}<input className="field" name={name} type="number" inputMode="numeric" min="1" max={MAX_PRICE} step="1" required={required} value={amount} onChange={(e) => setAmount(e.target.value)} /><span className="mt-1 block min-h-5 font-normal text-quiet">{Number(amount) >= 1000 && money(Number(amount))}</span></label>;
}

/** Adds a customer, or changes one. `draft` comes from a message the AI has read. */
export function CustomerForm({ customer, draft, close, saved }: { customer?: Customer; draft?: Draft & { words?: string }; close: () => void; saved: (id: number) => void }) {
  const start = customer ?? draft;
  const needs = start?.needs ?? NO_NEEDS;
  const [deal, setDeal] = useState<Deal>(needs.deal);
  const [bhk, setBhk] = useState(needs.bhk);
  const [must, setMust] = useState(needs.must);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name)).trim();
    const facts = {
      name: read("name"), phone: indianMobile(read("phone")), note: read("note"),
      needs: { deal, kind: read("kind") as Kind | "", bhk: bhk.toSorted((a, b) => a - b), sqft: Number(read("sqft")), areas: [...new Set(read("areas").split(",").map((a) => a.trim()).filter(Boolean))], budget: Number(read("budget")), must: FEATURES.filter((f) => must.includes(f)) },
    };
    if (customer) {
      edit("customers", customer.id, facts);
      saved(customer.id);
    } else {
      let id = 0;
      store.update((desk) => { id = nextId(desk.customers); return { ...desk, customers: [{ ...facts, words: draft?.words, id, answers: {}, ignored: [], links: [], visits: [], done: false }, ...desk.customers] }; });
      saved(id);
    }
  }

  return (
    <Modal title={customer ? "Edit customer" : draft ? "Check what was read" : "New customer"} onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        {draft && draft.checks.length > 0 && <ul className="grid gap-1 rounded-md bg-orange-50 p-3 text-sm font-semibold text-orange-950">{draft.checks.map((c) => <li key={c} className="flex gap-2"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />{c}</li>)}</ul>}
        <label className="label">Customer&apos;s name (use a made-up one)<input className="field" name="name" maxLength={60} defaultValue={start?.name} {...FILLED} /></label>
        <Segmented<Deal> label="Rent or buy" value={deal} onChange={setDeal} options={[{ value: "Rent", label: "Rent" }, { value: "Sale", label: "Buy" }]} />
        <label className="label">Type<select className="field" name="kind" defaultValue={needs.kind}><option value="">Any type</option>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <Chips label="BHK" options={[1, 2, 3, 4, 5]} value={bhk} onChange={setBhk} />
        <label className="label">Areas, with commas between them<input className="field" name="areas" maxLength={200} defaultValue={needs.areas.join(", ")} placeholder="Salt Lake, New Town" /></label>
        <Amount name="budget" label={deal === "Rent" ? "Highest rent a month (₹)" : "Highest price (₹)"} value={needs.budget} />
        <label className="label">Smallest size in sq ft, if it matters<input className="field" name="sqft" type="number" inputMode="numeric" min="1" max="100000" defaultValue={needs.sqft || ""} /></label>
        <Chips label="Must have" options={FEATURES} value={must} onChange={setMust} />
        <Phone name="phone" label="WhatsApp number (use a made-up one)" value={start?.phone ?? ""} />
        <label className="label">Note<input className="field" name="note" maxLength={200} defaultValue={start?.note} /></label>
        <button className="btn btn-primary min-h-12">{customer ? "Save changes" : "Save and see matches"}</button>
      </form>
    </Modal>
  );
}

export function PlaceForm({ place, close, saved }: { place?: Place; close: () => void; saved: (id: number) => void }) {
  const [deal, setDeal] = useState<Deal>(place?.deal ?? "Rent");
  const [kind, setKind] = useState<Kind>(place?.kind ?? "Flat");
  const [features, setFeatures] = useState(place?.features ?? []);
  const [photo, setPhoto] = useState(place?.photo ?? "");
  const [photoError, setPhotoError] = useState("");
  const home = kind === "Flat" || kind === "House";

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    shrink(url, MAX_PHOTO).then((small) => { setPhoto(small); setPhotoError(""); }, () => setPhotoError("That file couldn't be opened as a photo. Please try another.")).finally(() => URL.revokeObjectURL(url));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name)).trim();
    const facts = {
      title: read("title"), deal, kind, bhk: home ? Number(read("bhk")) : 0, sqft: Number(read("sqft")), area: read("area"), price: Number(read("price")), features: FEATURES.filter((f) => features.includes(f)), photo,
      owner: read("owner"), ownerPhone: indianMobile(read("ownerPhone")), address: read("address"),
    };
    if (place) {
      edit("places", place.id, facts);
      saved(place.id);
    } else {
      let id = 0;
      store.update((desk) => { id = nextId(desk.places); return { ...desk, places: [...desk.places, { ...facts, id, confirmedOn: todayInIndia(), open: true }] }; });
      saved(id);
    }
  }

  return (
    <Modal title={place ? "Edit property" : "Add property"} onClose={close}>
      <form onSubmit={save} className="grid gap-4">
        <Segmented<Deal> label="For rent or sale" value={deal} onChange={setDeal} options={[{ value: "Rent", label: "For rent" }, { value: "Sale", label: "For sale" }]} />
        <label className="label">Name customers will see<input className="field" name="title" maxLength={60} defaultValue={place?.title} placeholder="Lake View flat" {...FILLED} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="label">Type<select className="field" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
          {home && <label className="label">BHK<select className="field" name="bhk" defaultValue={place?.bhk || 2}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>}
        </div>
        <label className="label">Area<input className="field" name="area" maxLength={60} defaultValue={place?.area} placeholder="Salt Lake" {...FILLED} /></label>
        <Amount name="price" label={deal === "Rent" ? "Rent a month (₹)" : "Price (₹)"} value={place?.price ?? 0} required />
        <label className="label">Size in sq ft<input className="field" name="sqft" type="number" inputMode="numeric" min="1" max="100000" required defaultValue={place?.sqft} /></label>
        <Chips label="It has" options={FEATURES} value={features} onChange={setFeatures} />
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element -- the photo is already small and only on this device */}
          {photo && <img src={photo} alt="Your photo" className="mb-2 aspect-3/2 w-full rounded-md object-cover" />}
          <label className="btn btn-outline w-full cursor-pointer has-focus-visible:outline-3"><input type="file" accept="image/*" className="sr-only" onChange={choosePhoto} /><Camera aria-hidden className="size-4" />{photo ? "Change the photo" : "Add a photo"}</label>
          {photoError && <p role="alert" className="mt-1 text-sm font-semibold text-late">{photoError}</p>}
          <p className="mt-1 text-sm text-quiet">Without a photo, a drawing is shown.</p>
        </div>
        <fieldset className="grid gap-4 rounded-md border border-line bg-canvas p-3">
          <legend className="label px-1">Only for you. Customers never see this.</legend>
          <label className="label">Owner&apos;s name (use a made-up one)<input className="field" name="owner" maxLength={60} defaultValue={place?.owner} {...FILLED} /></label>
          <Phone name="ownerPhone" label="Owner's WhatsApp number" value={place?.ownerPhone ?? ""} />
          <label className="label">Exact address<input className="field" name="address" maxLength={120} defaultValue={place?.address} /></label>
        </fieldset>
        <button className="btn btn-primary min-h-12">{place ? "Save changes" : "Save and see who it suits"}</button>
      </form>
    </Modal>
  );
}
