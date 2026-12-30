"use client";

import { Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { encode } from "uqr";
import { inr } from "../format";
import { upiLink } from "../upi";
import { indianMobile, whatsappLink } from "../whatsapp";
import { Modal } from "./kit";

export function QrCode({ text, label }: { text: string; label: string }) {
  const { data, size } = encode(text, { border: 2 });
  const path = data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="mx-auto w-52 rounded-lg border border-line bg-white"><path d={path} fill="#0f172a" /></svg>;
}

export function UpiModal({ name, phone, purpose, amount, payee, upiId, close, paid }: {
  name: string;
  phone: string;
  purpose: string;
  amount: number;
  payee: string;
  upiId: string;
  close: () => void;
  paid: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = upiLink(upiId, payee, amount);
  const message = `Hello ${name}, please pay ${inr(amount)} to ${payee} for your ${purpose}.\nUPI ID: ${upiId}\n${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
    } catch {
      // The button shows the UPI ID, so it can still be read out or typed.
    }
  }

  return (
    <Modal title={`Collect ${inr(amount)}`} onClose={close}>
      <QrCode text={link} label="UPI QR code" />
      <p className="mt-2 text-center text-sm text-quiet">Demo code only. It can&apos;t take a real payment.</p>
      <button type="button" className="btn btn-outline mt-3 w-full" onClick={copy}><Copy aria-hidden className="size-4" /><span aria-live="polite">{copied ? "UPI ID copied" : upiId}</span></button>
      <a className="btn btn-whatsapp mt-2 w-full" target="_blank" rel="noreferrer" href={whatsappLink(message, indianMobile(phone))}><MessageCircle aria-hidden className="size-4" />Share UPI Link on WhatsApp</a>
      <button type="button" className="btn btn-primary mt-2 w-full" onClick={paid}>Mark as paid</button>
    </Modal>
  );
}
