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
          <div className={`${WIDE} py-12 lg:py-16`}>
            <h2 id="how-title" className="text-2xl font-bold tracking-tight">From demo to your own app</h2>
            <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
              {STEPS.map(({ title, text }, i) => (
                <li key={title}>
                  <h3 className="text-lg font-bold">{i + 1}. {title}</h3>
                  <p className="mt-1 text-quiet">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="partners" aria-labelledby="partners-title" className="bg-[#e3edf3]">
          <div className={`${WIDE} py-12 lg:py-16`}>
            <h2 id="partners-title" className="max-w-2xl text-2xl font-bold tracking-tight text-pretty">Do you work with small businesses? We&apos;d like to hear from you.</h2>
            <dl className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
              {PARTNERS.map(({ title, text }) => (
                <div key={title}>
                  <dt className="text-lg font-bold">{title}</dt>
                  <dd className="mt-1 text-quiet">{text}</dd>
                </div>
              ))}
            </dl>
            <a href="#talk" className="btn btn-outline mt-7">Share your thoughts</a>
          </div>
        </section>

        <TalkSection title="Tell us which job takes up too much of your day">
          <p>Describe how you handle it now, and we can work through some ideas together. Questions about the demos are welcome too.</p>
        </TalkSection>
      </main>
    </>
  );
}
