import { DemoApp } from "@/demos/DemoApp";
import { standaloneDemo } from "@/demos/registry";
import { Catalogue } from "./Catalogue";
import { SiteHeader, TalkSection, WIDE } from "./Site";

const STEPS = [
  { title: "Test the demo", text: "Try the full workflow with sample data, on your phone or laptop." },
  { title: "White label It", text: "Tailor it - add your logo, GSTIN, WhatsApp number and colours, and change the steps to match how you work." },
  { title: "Go live on web and mobile", text: "Your team opens it in a browser and adds it to the home screen. No app store needed." },
];

const PARTNERS = [
  { title: "CAs and tax consultants", text: "See how clients could send their papers on time, without repeated calls." },
  { title: "IT and hardware suppliers", text: "Try the demos on the phones and computers your customers already use." },
  { title: "Consultants and trade associations", text: "Tell us about a problem your members share. It could become the next demo." },
];

export default function Home() {
  if (standaloneDemo) return <DemoApp slug={standaloneDemo.slug} />;

  return (
    <>
      <SiteHeader />
      <main>
        <Catalogue />

        <section id="how" aria-labelledby="how-title" className="border-t border-line bg-white">
          <div className={`${WIDE} py-14 lg:py-20`}>
            <h2 id="how-title" className="text-2xl font-bold tracking-tight sm:text-3xl">From demo to your own app</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {STEPS.map(({ title, text }, i) => (
                <li key={title} className="border-t-2 border-ink pt-4">
                  <h3 className="text-lg font-bold">{i + 1}. {title}</h3>
                  <p className="mt-1 max-w-sm text-quiet">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="partners" aria-labelledby="partners-title">
          <div className={`${WIDE} grid gap-8 py-14 lg:grid-cols-[1fr_1.4fr] lg:gap-16 lg:py-20`}>
            <div>
              <h2 id="partners-title" className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">Do you work with small businesses? We&apos;d like to hear from you.</h2>
              <p className="mt-3 max-w-md text-lg text-quiet">You see their daily problems up close. Try the demos and tell us what would help them.</p>
              <a href="#talk" className="btn btn-primary mt-6 bg-ink">Share your thoughts</a>
            </div>
            <dl className="divide-y divide-line border-y border-line">
              {PARTNERS.map(({ title, text }) => (
                <div key={title} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[1fr_1.5fr]">
                  <dt className="font-bold">{title}</dt>
                  <dd className="text-quiet">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <TalkSection title="Tell us which job takes up too much of your day">
          <p>Describe how you handle it now, and we can work through some ideas together. Questions about the demos are welcome too.</p>
        </TalkSection>
      </main>
    </>
  );
}
