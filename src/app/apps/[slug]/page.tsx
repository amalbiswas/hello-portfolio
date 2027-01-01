import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { demos, standaloneDemo } from "@/demos/registry";
import { QrCode } from "@/shared/ui/UpiModal";
import { boardOf } from "../../AppIcon";
import { AppTile, PHONE, TILES } from "../../AppTile";
import { AskButton } from "../../AskButton";
import { SITE_URL, SiteHeader, TalkSection, WIDE } from "../../Site";
import { StickyDemo } from "../../StickyDemo";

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

const TITLE = "text-2xl font-bold tracking-tight sm:text-3xl";

export default async function AppPage({ params }: PageProps<"/apps/[slug]">) {
  if (standaloneDemo) redirect("/");
  const { slug } = await params;
  const app = demos.find((d) => d.slug === slug);
  if (!app) notFound();
  const shots = `/shots/${slug}`;
  // Starting after this app, so that every app is suggested somewhere.
  const at = demos.indexOf(app);
  const related = [...demos.slice(at + 1), ...demos.slice(0, at)].filter((d) => d.jobs.some((job) => app.jobs.includes(job))).slice(0, 3);
  const limits = [
    ["Sample data", `Everything in the demo is made up, and your changes stay in your browser. ${app.saved ?? ""} Please don't enter real customer details.`],
    ["AI and WhatsApp", `${app.ai ?? "This app doesn't use AI."} ${app.noWhatsApp ? "It doesn't send WhatsApp messages." : "WhatsApp opens with the message ready, and nothing goes out until you press send."}`],
    ["For daily use", `A real setup would still need: ${app.real[0].toLowerCase()}${app.real.slice(1)}`],
  ];

  return (
    <>
      <SiteHeader />
      <main>
        <section className={boardOf(slug)}>
          <div className={`${WIDE} pt-2 pb-10 lg:pt-6 lg:pb-16`}>
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 text-sm">
                <li><Link href="/#apps" className="flex min-h-11 min-w-11 items-center underline underline-offset-4 hover:decoration-2">Apps</Link></li>
                <li className="flex items-center gap-1.5"><ChevronRight aria-hidden className="size-4" />{app.industries[0]}</li>
              </ol>
            </nav>
            <div className="mt-2 flex items-end justify-between gap-10">
              <div>
                <h1 className="text-4xl leading-tight font-bold tracking-tight lg:text-6xl">{app.title}</h1>
                <p className="mt-1">For {app.audience.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}</p>
                <p className="mt-4 max-w-2xl text-xl leading-snug font-medium text-pretty lg:text-2xl">{app.pain}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <StickyDemo>
                    <Link href={`/demos/${slug}`} className={`btn min-h-12 w-full px-6 text-base max-md:border-current ${boardOf(slug).includes("text-white") || slug === "dues-diplomat" ? "bg-white text-ink" : "bg-ink text-white"}`}>Open the demo</Link>
                  </StickyDemo>
                  <AskButton about={app.title} label="Ask about this app" className="min-h-12 border-current px-5 text-base hover:underline max-sm:w-full" />
                </div>
              </div>
              <div className="w-40 shrink-0 text-center max-lg:hidden [&_svg]:mx-auto [&_svg]:w-32">
                <QrCode text={`${SITE_URL}/demos/${slug}`} label={`QR code that opens the ${app.title} demo`} />
                <p className="mt-2 text-sm">Scan to try it on your phone</p>
              </div>
            </div>
            <h2 className="sr-only">How it works</h2>
            <ol className="-mx-4 mt-10 flex snap-x gap-5 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 lg:mt-14 lg:gap-12">
              {app.steps.map(({ title, text }, i) => (
                <li key={title} className="flex w-[76%] max-w-80 shrink-0 snap-center flex-col md:mx-auto md:w-full">
                  <h3 className="text-xl leading-tight font-bold">{i + 1}. {title}</h3>
                  <p className="mt-1 mb-4 flex-1">{text}</p>
                  <div className={`rounded-[2rem] border-[6px] shadow-xl lg:rounded-[2.5rem] lg:border-8 ${PHONE}`}>
                    <Image src={`${shots}/step-${i + 1}.webp`} alt={`Phone screen: ${title}`} width={780} height={1560} preload={i === 0} sizes="(min-width: 768px) 320px, 76vw" className="w-full rounded-[1.6rem] lg:rounded-4xl" />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="does" className={`${WIDE} py-12 lg:py-16`}>
          <h2 id="does" className={TITLE}>What it does</h2>
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
            <figure className="lg:sticky lg:top-8">
              <div className={`rounded-xl border-[6px] shadow-xl lg:border-[10px] ${PHONE}`}><Image src={`${shots}/laptop.webp`} alt={`${app.title} on a laptop`} width={1920} height={1200} sizes="(min-width: 1024px) 55vw, 100vw" className="w-full rounded-md" /></div>
              <figcaption className="mt-3 text-sm text-quiet">The same app on a laptop</figcaption>
            </figure>
            <dl className="divide-y divide-line border-y border-line">
              {app.features.map(({ title, text }) => <div key={title} className="py-4"><dt className="font-bold">{title}</dt><dd className="mt-0.5 text-quiet">{text}</dd></div>)}
            </dl>
          </div>
        </section>

        <section aria-labelledby="problem" className="border-y border-line bg-white">
          <div className={`${WIDE} py-12 lg:py-16`}>
            <h2 id="problem" className={TITLE}>The everyday problem</h2>
            <dl className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
              {app.change.slice(0, 3).map(({ now, then }) => (
                <div key={now}>
                  <dt className="text-xl leading-snug font-bold text-balance">{now}.</dt>
                  <dd className="mt-2 text-quiet">With {app.title}: {then[0].toLowerCase()}{then.slice(1)}.</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section aria-labelledby="limits" className={`${WIDE} py-12 lg:py-16`}>
          <h2 id="limits" className={TITLE}>Good to know</h2>
          <dl className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
            {limits.map(([name, text]) => <div key={name}><dt className="text-lg font-bold">{name}</dt><dd className="mt-1 text-quiet">{text}</dd></div>)}
          </dl>
        </section>

        <section aria-labelledby="more" className="border-t border-line bg-white">
          <div className={`${WIDE} py-12 lg:py-16`}>
            <h2 id="more" className="text-2xl font-bold tracking-tight">Related apps</h2>
            <ul className={`mt-6 ${TILES}`}>{related.map((other) => <AppTile key={other.slug} app={other} />)}</ul>
            <Link href="/#apps" className="btn btn-outline mt-6">See all {demos.length} apps</Link>
          </div>
        </section>

        <TalkSection title={`Would ${app.title} fit your ${app.industries[0] === "Housing societies" ? "society" : "business"}?`} app={app.title}>
          <p>Tell us how you do this job today. We can go through the demo together and note what should change for you.</p>
        </TalkSection>
      </main>
    </>
  );
}
