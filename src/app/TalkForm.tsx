"use client";

import { MessageCircle } from "lucide-react";
import type { FormEvent } from "react";
import { demos } from "@/demos/registry";
import { OWNER_WHATSAPP, whatsappLink } from "@/shared/whatsapp";

const ROLES = ["I run a business", "I help run a housing society", "I serve businesses and want to partner", "I'm just looking"];

export function TalkForm({ app }: { app?: string }) {
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name)).trim();
    const lines = [`Hello, I'm ${text("name")}. ${text("role")}.`, `App: ${text("app")}`, text("message")];
    window.open(whatsappLink(lines.filter(Boolean).join("\n\n"), OWNER_WHATSAPP), "_blank", "noopener");
  }

  return (
    <form onSubmit={send} className="grid gap-4 self-start rounded-lg bg-white p-5 text-ink sm:p-7">
      <label className="label">
        Your name
        <input className="field" name="name" autoComplete="name" required maxLength={60} pattern=".*\S.*" title="Please fill this in" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          About you
          <select className="field" name="role">{ROLES.map((role) => <option key={role}>{role}</option>)}</select>
        </label>
        <label className="label">
          App you&apos;re interested in
          <select className="field" name="app" defaultValue={app}>
            {!app && <option>Not sure yet</option>}
            {demos.map(({ title }) => <option key={title}>{title}</option>)}
            <option>Something new</option>
          </select>
        </label>
      </div>
      <label className="label">
        What would you like to make easier? (optional)
        <textarea className="field py-2.5" name="message" rows={3} maxLength={600} placeholder="For example, chasing fees every month" />
      </label>
      <button className="btn btn-whatsapp min-h-12 text-base"><MessageCircle aria-hidden className="size-5" />Continue on WhatsApp</button>
      <p className="text-sm text-quiet">WhatsApp opens with your message ready. Nothing is sent until you press send.</p>
    </form>
  );
}
