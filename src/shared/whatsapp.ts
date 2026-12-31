/** The number behind the contact form on the home page. */
export const OWNER_WHATSAPP = "919051737503";

/** The longest pasted message, in characters, that the AI is asked to read. */
export const MAX_MESSAGE = 1500;

/** Without a phone number, WhatsApp asks the sender to pick the recipient. */
export function whatsappLink(text: string, phone = ""): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** The number with its 91 country code, or "" when it isn't an Indian mobile number. */
export function indianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : "";
}
