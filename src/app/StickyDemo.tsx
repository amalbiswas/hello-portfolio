"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Wraps the first "Open the demo" button. On a phone, a copy stays at the bottom once it has scrolled away, until the contact form. */
export function StickyDemo({ children }: { children: ReactNode }) {
  const first = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const check = () => setAway(first.current!.getBoundingClientRect().bottom < 0 && document.getElementById("talk")!.getBoundingClientRect().top > window.innerHeight);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  return (
    <>
      <div ref={first} className="max-sm:w-full">{children}</div>
      {away && <div className="fixed inset-x-0 bottom-0 z-30 hidden border-t border-line bg-white px-4 py-2.5 text-ink max-md:tall:block">{children}</div>}
    </>
  );
}
