/** Without a phone number, WhatsApp asks the sender to pick the recipient. */
export function whatsappLink(text: string, phone = ""): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
