import { Check, ChevronRight, Play } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { demos, standaloneDemo } from "@/demos/registry";
import { AppIcon, toneOf } from "../../AppIcon";
import { AppTile } from "../../AppTile";
import { AskButton } from "../../AskButton";
import { SiteHeader, TalkSection, WIDE } from "../../Site";

export const dynamicParams = false;

export function generateStaticParams() {
  return demos.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/apps/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const app = demos.find((d) => d.slug === slug);
  if (!app) return {};
  const title = `${app.title} for ${app.audience.toLowerCase().replace(/^ca /, "CA ")}`;
  // The picture and text WhatsApp shows when someone shares the link.
  return { title, description: app.pain, openGraph: { title, description: app.pain, images: [{ url: `/shots/${slug}/share.jpg`, width: 1200, height: 630 }] } };
}

function Phone({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure className="min-w-0">
      <div className="overflow-hidden rounded-[1.75rem] border-6 border-ink bg-ink">
        <Image src={src} alt={alt} width={390} height={780} sizes="(min-width: 1024px) 300px, 45vw" className="w-full rounded-[1.35rem]" />
      </div>
      <figcaption className="mt-3 text-center text-sm font-semibold">{caption}</figcaption>
    </figure>
  );
}

export default async function AppPage({ params }: PageProps<"/apps/[slug]">) {
  if (standaloneDemo) redirect("/");
  const { slug } = await params;
  const app = demos.find((d) => d.slug === slug);
  if (!app) notFound();
  const facts = [
    ["Made for", app.audience],
    ["Works on", "Phone, tablet, laptop and TV, in the browser"],
    ["We adapt", "Name, logo, colours, GSTIN, prices and steps"],
    ["Demo data", "Made up. You don't need an account"],
  ];

  return (
    <>
      <SiteHeader />
      <main>
        <nav aria-label="Breadcrumb" className="border-b border-line bg-white">
          <ol className={`${WIDE} flex items-center gap-1.5 text-sm`}>
            <li><Link href="/#apps" className="flex min-h-11 items-center text-quiet hover:text-ink hover:underline">Apps</Link></li>
            <li className="flex items-center gap-1.5 text-quiet max-sm:hidden"><ChevronRight aria-hidden className="size-4" />{app.sector}</li>
            <li aria-current="page" className="flex items-center gap-1.5 font-semibold"><ChevronRight aria-hidden className="size-4 text-quiet" />{app.title}</li>
          </ol>
        </nav>

        <section className={`${WIDE} grid items-center gap-8 py-8 lg:grid-cols-[1.45fr_1fr] lg:gap-12 lg:py-12`}>
          <div className={`rounded-lg p-4 sm:p-8 max-lg:order-2 ${toneOf(slug)}`}>
            <Image src={`/shots/${slug}/laptop.webp`} alt={`${app.title} open on a laptop`} width={1280} height={800} preload sizes="(min-width: 1024px) 55vw, 100vw" className="w-full rounded-md shadow-xl shadow-black/30" />
          </div>
          <div>
            <div className="flex items-center gap-4">
              <AppIcon slug={slug} className="size-16" />
              <div><h1 className="text-3xl leading-tight font-bold tracking-tight">{app.title}</h1><p className="text-quiet">{app.sector}</p></div>
            </div>
            <p className="mt-5 text-xl leading-snug">{app.pain}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/demos/${slug}`} className="btn btn-saffron min-h-12 px-5 text-base max-sm:w-full"><Play aria-hidden className="size-4" />Open the live demo</Link>
              <AskButton about={app.title} label="Ask about this app" className="btn-outline min-h-12 px-5 text-base max-sm:w-full" />
            </div>
            <dl className="mt-7 divide-y divide-line border-y border-line text-sm">
              {facts.map(([name, value]) => <div key={name} className="grid grid-cols-[6rem_1fr] gap-3 py-2.5"><dt className="text-quiet">{name}</dt><dd className="font-semibold">{value}</dd></div>)}
            </dl>
          </div>
        </section>

        <section aria-labelledby="features" className="border-y border-line bg-white">
          <div className={`${WIDE} grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-20`}>
            <div>
              <h2 id="features" className="text-2xl font-bold tracking-tight sm:text-3xl">What it does</h2>
              <ul className="mt-6 grid gap-6">
                {app.features.map(({ title, text }) => (
                  <li key={title} className="flex gap-3">
                    <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-emerald-700" />
                    <div><h3 className="font-bold">{title}</h3><p className="max-w-prose text-quiet">{text}</p></div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-4 sm:gap-8">
              <Phone src={`/shots/${slug}/phone.webp`} alt={`${app.title} on the owner's phone`} caption="Your screen" />
              <Phone src={`/shots/${slug}/customer.webp`} alt={app.customerSees} caption={app.customerSees} />
            </div>
          </div>
        </section>

        <section className={`${WIDE} grid gap-12 py-14 lg:grid-cols-[1fr_1.45fr] lg:gap-16 lg:py-20`}>
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How a job goes through</h2>
            <ol className="mt-6 grid list-decimal gap-3 pl-6 text-lg marker:font-bold">{app.steps.map((step) => <li key={step} className="pl-2">{step}</li>)}</ol>
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">What changes for you</h2>
            <table className="mt-6 w-full table-fixed border-y border-line text-left">
              <thead><tr className="border-b border-line text-sm"><th className="py-3 pr-4 font-semibold text-quiet">The usual way</th><th className="py-3 font-semibold">With {app.title}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {app.change.map(({ now, then }) => <tr key={now} className="align-top"><td className="py-3.5 pr-4 text-quiet">{now}</td><td className="py-3.5 font-semibold">{then}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="more" className="border-t border-line bg-white">
          <div className={`${WIDE} py-14`}>
            <h2 id="more" className="text-2xl font-bold tracking-tight">More apps</h2>
            {/* The next three in the catalogue, going round to the start. */}
            <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((n) => demos[(demos.indexOf(app) + n) % demos.length]).map((other, i) => <AppTile key={other.slug} app={other} className={i === 2 ? "md:max-xl:hidden" : ""} />)}
            </ul>
          </div>
        </section>

        <TalkSection title={`Would ${app.title} fit your business?`} app={app.title}>
          <p>Tell us how you do this job today. We can go through the demo together and note what should change for you.</p>
        </TalkSection>
      </main>
    </>
  );
}
