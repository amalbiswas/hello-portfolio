import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/shared/whatsapp";

export function WhatsApp({ text, phone, label, about, showToast, className = "" }: { text: string; phone: string; label: string; about?: string; showToast: (text: string) => void; className?: string }) {
  return <a className={`btn btn-whatsapp ${className}`} target="_blank" rel="noreferrer" aria-label={about && `${label}: ${about}`} href={whatsappLink(text, phone)} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />{label}</a>;
}
