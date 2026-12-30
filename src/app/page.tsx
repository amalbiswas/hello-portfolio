import { MessageCircle } from "lucide-react";
import { DemoApp } from "@/demos/DemoApp";
import { standaloneDemo } from "@/demos/registry";
import { OWNER_WHATSAPP, whatsappLink } from "@/shared/whatsapp";
import { DemoGrid } from "./DemoGrid";
import { CounterArt, PaintArt, TryArt } from "./StepArt";
import { Street } from "./Street";
import { TalkForm } from "./TalkForm";

const STEPS = [
  { Art: TryArt, title: "Test the demo", text: "Try each workflow with sample data. You don't need an account." },
  { Art: PaintArt, title: "White label It", text: "Your logo, GSTIN, WhatsApp number, brand colours and business rules." },
  { Art: CounterArt, title: "Go live on web and mobile", text: "Your team opens it in a browser and adds it to the home screen. No app store needed." },
];

export default function Home() {
  if (standaloneDemo) return <DemoApp slug={standaloneDemo.slug} />;

  return (
    <>
      <header className="sticky top-0 z-40 bg-ink text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 lg:px-6">
          <p className="mr-auto flex items-center gap-2.5 leading-tight font-extrabold tracking-tight">
            <svg aria-hidden viewBox="0 0 64 64" className="size-8 shrink-0"><rect width="64" height="64" rx="14" fill="#f97316" /><path d="M16 46V20l16 15 16-15v26" fill="none" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            MSME Automation Hub
          </p>
          <nav aria-label="Main" className="flex text-sm font-semibold">
            <a href="#demos" className="flex min-h-11 items-center px-3 text-slate-200 hover:text-white max-md:hidden">Live Demos</a>
            <a href="#how" className="flex min-h-11 items-center px-3 text-slate-200 hover:text-white max-md:hidden">How It Works</a>
            <a href="#talk" className="btn btn-saffron ml-2 shrink-0">Let&apos;s talk</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-6xl px-4 pt-12 pb-10 lg:px-6 lg:pt-16">
            <h1 className="max-w-3xl text-4xl leading-[1.08] font-extrabold tracking-tight text-balance sm:text-6xl">Stop Losing Leads to Slow Replies.</h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-300">
              Working apps for workshops, wholesalers, CA firms, clinics and gyms. Step into a shop to try its app.
            </p>
          </div>
          <Street />
        </section>

        <section id="demos" aria-labelledby="demos-title" className="mx-auto max-w-6xl px-4 py-14 lg:px-6 lg:py-20">
          <h2 id="demos-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Pick your trade. Try the app.</h2>
          <p className="mt-2 max-w-2xl text-lg text-quiet">Every demo opens with sample data, so you can see the full workflow straight away.</p>
          <DemoGrid />
        </section>

        <section id="how" aria-labelledby="how-title" className="bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 lg:px-6 lg:py-20">
            <h2 id="how-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">From demo to your own app</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {STEPS.map(({ Art, title, text }, i) => (
                <li key={title}>
                  <Art />
                  <h3 className="mt-4 text-xl font-bold">{i + 1}. {title}</h3>
                  <p className="mt-1 text-quiet">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="talk" aria-labelledby="talk-title" className="bg-[#065f46] text-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:px-6 lg:py-20">
            <div>
              <h2 id="talk-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Let&apos;s talk about your business</h2>
              <p className="mt-4 max-w-md text-lg text-emerald-50">
                Which job takes up too much of your day? Tell us how you handle it now, and we can work through some ideas together. Questions about the demos are welcome too.
              </p>
              <p className="mt-6 text-emerald-50">Prefer to write directly?</p>
              <a
                href={whatsappLink("Hello, I saw your demo apps and would like to learn more.", OWNER_WHATSAPP)} target="_blank" rel="noreferrer"
                className="mt-1 inline-flex min-h-11 items-center gap-2.5 text-2xl font-extrabold underline decoration-2 underline-offset-4 hover:decoration-4"
              >
                <MessageCircle aria-hidden className="size-6" />+91 90517 37503
              </a>
            </div>
            <TalkForm />
          </div>
        </section>
      </main>

      <footer className="bg-ink text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-8 text-sm lg:px-6">
          <p className="font-bold text-white">MSME Automation Hub</p>
          <p>Developed by Amal Krishna Biswas</p>
        </div>
      </footer>
    </>
  );
}
