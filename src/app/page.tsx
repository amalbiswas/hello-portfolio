import { MessageCircle, MousePointerClick, Palette, Rocket } from "lucide-react";
import { DemoApp } from "@/demos/DemoApp";
import { standaloneDemo } from "@/demos/registry";
import { whatsappLink } from "@/shared/whatsapp";
import { DemoGrid } from "./DemoGrid";

const STEPS = [
  { icon: MousePointerClick, title: "Test the demo", text: "Try each workflow with sample data. You don't need an account." },
  { icon: Palette, title: "We white-label it", text: "Your logo, GSTIN, WhatsApp number, brand colours and business rules." },
  { icon: Rocket, title: "Go live on web and mobile", text: "Your team opens it in a browser and adds it to the home screen. No app store needed." },
];

const PROOF = [["2-Min", "Quotations"], ["Zero", "App Fatigue"], ["10-Min", "White-Label Setup"]];

export default function Home() {
  if (standaloneDemo) return <DemoApp slug={standaloneDemo.slug} />;

  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const chat = phone && whatsappLink("Hello, I tried your live demos and would like to know more.", phone);
  const audit = phone && whatsappLink("Hello, I would like to book a free workflow audit for my business.", phone);

  return (
    <div className={chat ? "max-md:pb-20" : ""}>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 lg:px-6">
          <p className="mr-auto flex items-center gap-2.5 font-extrabold tracking-tight">
            <svg aria-hidden viewBox="0 0 64 64" className="size-8"><rect width="64" height="64" rx="14" fill="#f97316" /><path d="M16 46V20l16 15 16-15v26" fill="none" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            MSME Automation Hub
          </p>
          <nav aria-label="Main" className="hidden gap-2 text-sm font-semibold md:flex">
            <a href="#demos" className="flex min-h-11 items-center px-3 text-slate-200 hover:text-white">Live Demos</a>
            <a href="#how" className="flex min-h-11 items-center px-3 text-slate-200 hover:text-white">How It Works</a>
          </nav>
          {audit && <a href={audit} className="btn btn-saffron max-sm:hidden">Book Free Audit</a>}
        </div>
      </header>

      <main>
        <section className="overflow-hidden bg-ink bg-[radial-gradient(60rem_36rem_at_80%_10%,#312e81aa,transparent_70%)] text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-[1.15fr_1fr] lg:px-6 lg:py-20">
            <div>
              <p><span className="pill border border-white/20 bg-white/10 text-slate-100">Built for Indian MSMEs</span></p>
              <h1 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight text-balance sm:text-6xl">Stop Losing Leads to Slow Replies.</h1>
              <p className="mt-5 max-w-xl text-lg text-slate-300">
                Test live, ready-to-deploy WhatsApp automation apps built for manufacturing, CA firms, clinics, and local businesses.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#demos" className="btn btn-saffron min-h-12 px-6 text-base">Explore Live Demos</a>
                {chat && (
                  <a href={chat} className="btn min-h-12 border-emerald-400 px-6 text-base text-white hover:bg-emerald-400/10">
                    <MessageCircle aria-hidden className="size-5 text-emerald-400" />Chat on WhatsApp
                  </a>
                )}
              </div>
              <ul className="mt-10 grid max-w-xl grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
                {PROOF.map(([big, small]) => (
                  <li key={small} className="px-3 first:pl-0 sm:px-5">
                    <strong className="block text-xl font-extrabold sm:text-2xl">{big}</strong>
                    <span className="text-sm text-slate-300">{small}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Reply />
          </div>
        </section>

        <section id="demos" aria-labelledby="demos-title" className="mx-auto max-w-6xl px-4 py-14 lg:px-6 lg:py-20">
          <h2 id="demos-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Pick your trade. Try the app.</h2>
          <p className="mt-2 max-w-2xl text-lg text-quiet">Every demo opens with sample data, so you can see the full workflow straight away.</p>
          <DemoGrid />
        </section>

        <section id="how" aria-labelledby="how-title" className="border-y border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 lg:px-6 lg:py-20">
            <h2 id="how-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">From demo to your own app</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="card p-6">
                  <span className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-xl bg-ink text-saffron"><Icon aria-hidden className="size-6" /></span>
                    <span className="text-sm font-bold text-quiet">Step {i + 1}</span>
                  </span>
                  <h3 className="mt-5 text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-quiet">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-8 text-sm lg:px-6">
          <p className="font-bold text-white">MSME Automation Hub</p>
          <p>Developed by Amal Krishna Biswas</p>
        </div>
      </footer>

      {audit && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white p-3 md:hidden">
          <a href={audit} className="btn btn-whatsapp w-full"><MessageCircle aria-hidden className="size-5" />Chat on WhatsApp for Free Audit</a>
        </div>
      )}
    </div>
  );
}

/** The headline, shown: an enquiry arrives and a priced quotation goes back. */
function Reply() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md pb-6 text-ink">
      <p className="w-4/5 rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-sm font-medium shadow-lg">
        Need rate for 100 pcs SS 304 flange, 4 inch. Urgent please.
        <span className="mt-1 block text-right text-xs text-quiet">10:42 AM</span>
      </p>
      <div className="mt-4 ml-auto w-[88%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-2.5 shadow-lg">
        <div className="rounded-lg bg-white p-4">
          <div className="flex items-start justify-between border-b-2 border-ink pb-3">
            <span className="font-extrabold">Quotation</span>
            <span className="text-xs text-quiet">QT-0107</span>
          </div>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1.5 text-sm">
            <dt>SS 304 Flange, 100 Nos</dt><dd className="text-right">₹40,000</dd>
            <dt className="text-quiet">CGST 9%</dt><dd className="text-right text-quiet">₹3,600</dd>
            <dt className="text-quiet">SGST 9%</dt><dd className="text-right text-quiet">₹3,600</dd>
          </dl>
          <p className="mt-3 flex items-baseline justify-between border-t border-line pt-3 font-bold">Total<span className="text-2xl font-extrabold">₹47,200</span></p>
        </div>
        <p className="px-2 pt-2 text-right text-xs text-slate-600">10:44 AM</p>
      </div>
    </div>
  );
}
