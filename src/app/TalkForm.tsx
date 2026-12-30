"use client";

import { MessageCircle } from "lucide-react";
import type { FormEvent } from "react";
import { OWNER_WHATSAPP, whatsappLink } from "@/shared/whatsapp";

const TRADES = ["Manufacturing", "Wholesale or trading", "CA or tax practice", "Clinic or salon", "Gym or fitness", "Something else"];

export function TalkForm() {
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name)).trim();
    window.open(
      whatsappLink(`Hello, I'm ${text("name")}. My line of business: ${text("trade")}.\n\n${text("message")}`, OWNER_WHATSAPP),
      "_blank", "noopener",
    );
  }

  return (
    <form onSubmit={send} className="grid gap-4 rounded-lg bg-white p-5 text-ink sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          Your name
          <input className="field" name="name" autoComplete="name" required maxLength={60} pattern=".*\S.*" title="Please fill this in" />
        </label>
        <label className="label">
          Your business
          <select className="field" name="trade">{TRADES.map((trade) => <option key={trade}>{trade}</option>)}</select>
        </label>
      </div>
      <label className="label">
        What would you like to make easier?
        <textarea className="field py-2.5" name="message" rows={4} required maxLength={600} placeholder="For example, chasing fees every month" />
      </label>
      <button className="btn btn-whatsapp min-h-12 text-base"><MessageCircle aria-hidden className="size-5" />Continue on WhatsApp</button>
      <p className="text-sm text-quiet">WhatsApp opens with your message ready. Nothing is sent until you press send.</p>
    </form>
  );
}
