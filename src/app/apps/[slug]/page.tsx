import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { demos, standaloneDemo } from "@/demos/registry";
import { QrCode } from "@/shared/ui/UpiModal";
import { toneOf } from "../../AppIcon";
import { AppTile, TILES } from "../../AppTile";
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

function Phone({ src, alt, title, text }: { src: string; alt: string; title: string; text: string }) {
  return (
    <figure className="min-w-0">
      <div className="overflow-hidden rounded-2xl border border-edge bg-white sm:rounded-3xl">
        <Image src={src} alt={alt} width={390} height={780} sizes="(min-width: 1024px) 300px, 45vw" className="w-full" />
      </div>
      <figcaption className="mt-3"><strong className="block leading-tight font-bold">{title}</strong><span className="text-sm text-quiet">{text}</span></figcaption>
    </figure>
  );
}

export default async function AppPage({ params }: PageProps<"/apps/[slug]">) {
  if (standaloneDemo) redirect("/");
  const { slug } = await params;
  const app = demos.find((d) => d.slug === slug);
  if (!app) notFound();
  const tone = toneOf(slug);
  const light = !tone.includes("text-white") && slug !== "gym-desk";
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
        <section className={tone}>
          <div className={`${WIDE} grid items-center gap-7 pt-2 lg:grid-cols-[1fr_1.35fr] lg:gap-12 lg:pt-6`}>
            <div className="lg:pb-10">
              <nav aria-label="Breadcrumb">
                <ol className="flex items-center gap-1.5 text-sm">
                  <li><Link href="/#apps" className="flex min-h-11 items-center underline underline-offset-4 hover:decoration-2">Apps</Link></li>
                  <li className="flex items-center gap-1.5"><ChevronRight aria-hidden className="size-4" />{app.industries[0]}</li>
                </ol>
              </nav>
              <h1 className="mt-2 text-4xl leading-tight font-bold tracking-tight lg:text-5xl">{app.title}</h1>
              <p className="mt-1">For {app.audience.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}</p>
              <p className="mt-4 max-w-lg text-xl leading-snug font-medium text-pretty">{app.pain}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <StickyDemo>
                  <Link href={`/demos/${slug}`} className={`btn min-h-12 w-full px-6 text-base max-md:border-current ${light ? "bg-ink text-white" : "bg-white text-ink"}`}>Open the demo</Link>
                </StickyDemo>
                <AskButton about={app.title} label="Ask about this app" className="min-h-12 border-current px-5 text-base hover:underline max-sm:w-full" />
              </div>
              <div className="mt-8 flex items-center gap-4 max-lg:hidden [&_svg]:mx-0 [&_svg]:w-24">
                <QrCode text={`${SITE_URL}/demos/${slug}`} label={`QR code that opens the ${app.title} demo`} />
                <p className="max-w-44 text-sm">Scan this to try the demo on your own phone.</p>
              </div>
            </div>
            {/* The page of a phone is easier to read on a phone, and the laptop's on a laptop. */}
            <Image src={`${shots}/phone.webp`} alt={`${app.title} on a phone`} width={780} height={1560} preload sizes="100vw" className="mx-auto aspect-[390/430] w-full max-w-md rounded-t-xl object-cover object-top md:hidden" />
            <Image src={`${shots}/laptop.webp`} alt={`${app.title} on a laptop`} width={1920} height={1200} preload sizes="(min-width: 1024px) 55vw, 100vw" className="w-full rounded-t-xl max-md:hidden lg:self-end" />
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

        <section aria-labelledby="how" className={`${WIDE} py-12 lg:py-16`}>
          <h2 id="how" className={TITLE}>How it works</h2>
          <ol className="mt-6 grid gap-10 md:grid-cols-3 md:gap-8">
            {app.steps.map(({ title, text }, i) => (
              <li key={title}>
                <h3 className="text-lg leading-tight font-bold">{i + 1}. {title}</h3>
                <p className="mt-1 text-quiet lg:min-h-12">{text}</p>
                <Image src={`${shots}/step-${i + 1}.webp`} alt={`Screen for: ${title}`} width={780} height={880} sizes="(min-width: 768px) 30vw, 100vw" className="mt-4 w-full rounded-xl border border-line object-cover object-top max-md:aspect-[390/340]" />
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="sides" className="border-y border-line bg-white">
          <div className={`${WIDE} grid gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-16`}>
            <div>
              <h2 id="sides" className={TITLE}>Two sides of one job</h2>
              <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-8">
                <Phone src={`${shots}/phone.webp`} alt={`${app.title} on your phone`} title="Your screen" text="What you and your staff use" />
                <Phone src={`${shots}/customer.webp`} alt={app.customerSees} title={slug === "dues-diplomat" ? "The paper copy" : "Their screen"} text={app.customerSees} />
              </div>
            </div>
            <div>
              <h2 className={TITLE}>What it does</h2>
              <dl className="mt-5 divide-y divide-line border-y border-line">
                {app.features.map(({ title, text }) => <div key={title} className="py-4"><dt className="font-bold">{title}</dt><dd className="mt-0.5 text-quiet">{text}</dd></div>)}
              </dl>
            </div>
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
