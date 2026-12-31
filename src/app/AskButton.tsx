"use client";

import { MessageCircle } from "lucide-react";
import { OWNER_WHATSAPP, whatsappLink } from "@/shared/whatsapp";

/** A button and not a link, so the number never shows on the page. */
export function AskButton({ about, label, className = "btn-whatsapp" }: { about: string; label: string; className?: string }) {
  return (
    <button
      type="button" className={`btn ${className}`} aria-label={`${label}: ${about}, on WhatsApp`}
      onClick={() => window.open(whatsappLink(`Hello, I saw ${about} on your website and would like to know more. My business is: `, OWNER_WHATSAPP), "_blank", "noopener")}
    >
      <MessageCircle aria-hidden className="size-4" />{label}
    </button>
  );
}
