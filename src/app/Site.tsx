import Link from "next/link";
import type { ReactNode } from "react";
import { EmailLink } from "./EmailLink";
import { TalkForm } from "./TalkForm";

export const SITE_URL = "https://msme-automation-hub.vercel.app";
export const WIDE = "mx-auto max-w-[80rem] px-4 lg:px-8";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className={`${WIDE} flex h-16 items-center gap-2`}>
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2.5 leading-tight font-bold tracking-tight">
          <svg aria-hidden viewBox="0 0 64 64" className="size-8 shrink-0"><rect width="64" height="64" rx="14" fill="#f97316" /><path d="M16 46V20l16 15 16-15v26" fill="none" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          MSME Automation Hub
        </Link>
        <nav aria-label="Main" className="flex text-sm font-semibold">
          {[["/#apps", "Apps"], ["/#how", "How it works"], ["/#partners", "Partners"]].map(([href, name]) => (
            <Link key={href} href={href} className="flex min-h-11 items-center px-3 text-quiet hover:text-ink max-md:hidden">{name}</Link>
          ))}
          <a href="#talk" className="btn btn-outline ml-2 shrink-0">Let&apos;s talk</a>
        </nav>
      </div>
    </header>
  );
}

/** The enquiry form and footer that close every page. */
export function TalkSection({ title, app, children }: { title: string; app?: string; children: ReactNode }) {
  return (
    <>
      <section id="talk" aria-labelledby="talk-title" className="bg-ink text-white">
        <div className={`${WIDE} grid gap-8 py-12 lg:grid-cols-2 lg:gap-16 lg:py-16`}>
          <div>
            <h2 id="talk-title" className="max-w-lg text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h2>
            <div className="mt-4 max-w-md text-lg text-slate-300">{children}</div>
            <p className="mt-8 text-slate-300">Prefer to write directly?</p>
            <EmailLink />
          </div>
          <TalkForm app={app} />
        </div>
      </section>
      <footer className="border-t border-slate-700 bg-ink text-sm text-slate-300">
        <div className={`${WIDE} flex flex-wrap justify-between gap-3 py-6`}>
          <p className="font-bold text-white">MSME Automation Hub</p>
          <p>Developed by Amal Krishna Biswas</p>
        </div>
      </footer>
    </>
  );
}
