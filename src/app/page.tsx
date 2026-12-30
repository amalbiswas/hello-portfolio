import Link from "next/link";
import { demos, standaloneDemo } from "@/demos/registry";
import { whatsappLink } from "@/shared/whatsapp";

const SHEETS = [
  { name: "Buyer PO", ready: true },
  { name: "Test certificate", ready: true },
  { name: "Inspection report", ready: true },
  { name: "Tax invoice", ready: false },
  { name: "Delivery challan", ready: false },
];

export default function Home() {
  if (standaloneDemo) return <standaloneDemo.App />;

  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <header className="py-6 text-xl font-bold">MSME Automation Hub</header>
      <main>
        <section className="grid items-center gap-12 py-8 md:grid-cols-[1.2fr_1fr] md:py-16">
          <div>
            <h1 className="max-w-xl text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl">
              Simple apps that take daily chasing off your desk.
            </h1>
            <p className="mt-6 max-w-lg text-xl text-quiet">
              Working demos for small manufacturers, wholesalers and local businesses. Open one on your phone and try
              it. You don&apos;t need an account.
            </p>
            <a href="#demos" className="btn-main mt-6">
              Choose a demo
            </a>
          </div>
          <figure className="mx-auto w-full max-w-sm">
            <ul className="pb-2">
              {SHEETS.map((sheet, i) => (
                <li
                  key={sheet.name}
                  style={{ marginLeft: `${i * 6}%` }}
                  className={`-mb-2 flex h-20 w-[76%] items-start justify-between gap-2 rounded-t-md border-2 px-4 py-2 font-semibold ${
                    sheet.ready ? "border-brand bg-white" : "border-dashed border-late bg-floor text-late"
                  }`}
                >
                  {sheet.name}
                  <span className="font-normal">{sheet.ready ? "Ready" : "Missing"}</span>
                </li>
              ))}
            </ul>
            <figcaption className="relative rounded-md bg-tag px-4 py-3 font-semibold">
              Hold the truck. Two papers are missing.
            </figcaption>
          </figure>
        </section>

        <section aria-labelledby="demos" className="border-t-2 border-ink py-10">
          <h2 id="demos" className="text-3xl font-bold">
            Try a demo
          </h2>
          <ul>
            {demos.map((demo) => (
              <li key={demo.slug} className="grid gap-4 py-6 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <h3 className="text-2xl font-bold">{demo.title}</h3>
                  <p className="text-quiet">{demo.audience}</p>
                  <p className="mt-2 max-w-xl">{demo.tagline}</p>
                </div>
                <Link href={`/demos/${demo.slug}`} className="btn-main">
                  Try the live demo
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="flex flex-col gap-4 border-t-2 border-ink py-8 md:flex-row md:items-center md:justify-between">
        <p className="max-w-xl">
          Built by Amal Krishna Biswas, a documentation consultant with more than 21 years in technical writing.
        </p>
        {phone && (
          <a href={whatsappLink("Hello, I saw your demo apps and would like to know more.", phone)} className="btn-plain">
            Ask us on WhatsApp
          </a>
        )}
      </footer>
    </div>
  );
}
