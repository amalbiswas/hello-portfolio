"use client";

import { Check, Plus, Trash2, TriangleAlert } from "lucide-react";
import type { InputHTMLAttributes } from "react";
import { inr } from "@/shared/format";
import { Segmented } from "@/shared/ui/kit";
import { indianMobile } from "@/shared/whatsapp";
import { PRESETS, UNITS } from "./config";
import { amount, isGstin, type Item, type Quote } from "./logic";
import { PartDrawing } from "./parts";

export type Change = (part: Partial<Quote>) => void;
/** `id` goes on the first field, so a tap on the paper can find it. */
type Shared = { id?: string };

function Field({ label, error, wide, ...input }: { label: string; error?: string; wide?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`label ${wide ? "col-span-full" : ""}`}>
      {label}
      <input maxLength={80} {...input} aria-invalid={!!error} className="field" />
      {error && <span className="mt-1 block font-medium text-late">{error}</span>}
    </label>
  );
}

export function CustomerFields({ quote, change, id }: Shared & { quote: Quote; change: Change }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
      <Field id={id} label="Company name" value={quote.company} onChange={(e) => change({ company: e.target.value })} />
      <Field label="Contact person" value={quote.client} onChange={(e) => change({ client: e.target.value })} />
      <Field
        label="WhatsApp number (+91)" type="tel" inputMode="tel" placeholder="Leave blank to choose later" value={quote.phone}
        error={quote.phone.trim().length >= 10 && !indianMobile(quote.phone) ? "This isn't a 10-digit mobile number." : undefined}
        onChange={(e) => change({ phone: e.target.value })}
      />
      <Field
        label="GSTIN (optional)" value={quote.gstin} autoCapitalize="characters"
        error={quote.gstin.length >= 15 && !isGstin(quote.gstin) ? "This doesn't look like a GSTIN." : undefined}
        onChange={(e) => change({ gstin: e.target.value.toUpperCase().trim() })}
      />
    </div>
  );
}

export function ItemFields({ item, change, remove, id }: Shared & { item: Item; change: (part: Partial<Item>) => void; remove: () => void }) {
  return (
    <>
      {item.check && (
        <div className="mb-3 rounded-(--control-radius) border border-amber-600 bg-amber-50 p-3">
          <p className="flex gap-2 text-sm"><TriangleAlert aria-hidden className="size-5 shrink-0 text-amber-700" /><span><strong>Please check.</strong> {item.check}</span></p>
          <button type="button" className="btn btn-outline mt-2 w-full" disabled={!amount(item)} onClick={() => change({ check: "" })}><Check aria-hidden className="size-4" />It is right</button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field wide id={id} label="Description" value={item.description} onChange={(e) => change({ description: e.target.value })} />
        <Field label="Quantity" type="number" min="0" step="any" inputMode="decimal" value={item.qty} onChange={(e) => change({ qty: e.target.value })} />
        <label className="label">
          Unit
          <select className="field" value={item.unit} onChange={(e) => change({ unit: e.target.value })}>{UNITS.map((unit) => <option key={unit}>{unit}</option>)}</select>
        </label>
        <Field label="Rate (₹)" type="number" min="0" step="any" inputMode="decimal" value={item.rate} onChange={(e) => change({ rate: e.target.value })} />
        <Field label="HSN code" inputMode="numeric" value={item.hsn} onChange={(e) => change({ hsn: e.target.value.replace(/\D/g, "").slice(0, 8) })} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <button type="button" className="btn -ml-3 px-3 text-late hover:bg-late/10" onClick={remove}><Trash2 aria-hidden className="size-4" />Remove</button>
        <p className="font-bold">{inr(amount(item))}</p>
      </div>
    </>
  );
}

export function TermsFields({ quote, change, id }: Shared & { quote: Quote; change: Change }) {
  return (
    <>
      <Segmented
        label="GST type" value={quote.interState ? "inter" : "intra"} onChange={(v) => change({ interState: v === "inter" })}
        options={[{ value: "intra", label: "Same state" }, { value: "inter", label: "Other state" }]}
      />
      <p className="mt-2 text-sm text-quiet">{quote.interState ? "18% IGST" : "9% CGST and 9% SGST"}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field id={id} label="Delivery time" value={quote.delivery} onChange={(e) => change({ delivery: e.target.value })} />
        <Field label="Valid for (days)" type="number" min="1" max="365" inputMode="numeric" value={quote.validDays} onChange={(e) => change({ validDays: e.target.value })} />
      </div>
    </>
  );
}

export function AddItem({ add, id }: Shared & { add: (item: Omit<Item, "id">) => void }) {
  return (
    <>
      <div role="group" aria-label="Your regular parts" className="grid grid-cols-2 gap-2">
        {PRESETS.map((preset, i) => (
          <button
            key={preset.description} id={i ? undefined : id} type="button" onClick={() => add(preset)}
            className="grid min-w-0 content-between overflow-hidden rounded-(--control-radius) border border-line text-left text-sm font-semibold hover:border-brand"
          >
            <PartDrawing name={preset.description} className="drawing h-20 w-full p-2" />
            <span className="block p-2 leading-tight">{preset.description}<span className="block font-normal text-quiet">{inr(Number(preset.rate))} a {preset.unit === "Nos" ? "piece" : preset.unit.toLowerCase()}</span></span>
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => add({ description: "", hsn: "", qty: "1", unit: UNITS[0], rate: "" })}><Plus aria-hidden className="size-4" />Something else</button>
    </>
  );
}
