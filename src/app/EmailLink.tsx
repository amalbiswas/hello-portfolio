"use client";

import { Mail } from "lucide-react";
import { useState } from "react";

/** Base64 keeps the address out of the page and the code, where spam bots look for it. */
const HIDDEN = "YW1hbC5iaXN3YXNAZ21haWwuY29t";

export function EmailLink() {
  const [address, setAddress] = useState("");

  function open() {
    const email = atob(HIDDEN);
    setAddress(email);
    window.location.href = `mailto:${email}?subject=${encodeURIComponent("Question from your demo website")}`;
  }

  return (
    <>
      <button
        type="button" onClick={open}
        className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-xl font-extrabold underline decoration-2 underline-offset-4 hover:decoration-4"
      >
        <Mail aria-hidden className="size-6" />Click here to send an email
      </button>
      <p role="status" className="text-emerald-50">{address && <>If your email app didn&apos;t open, write to <span className="block font-bold">{address}</span></>}</p>
    </>
  );
}
