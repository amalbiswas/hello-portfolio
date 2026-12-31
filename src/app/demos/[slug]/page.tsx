import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DemoApp } from "@/demos/DemoApp";
import { demos, standaloneDemo } from "@/demos/registry";

// Apps on the new AppShell carry these links in their own menu. Once every app has moved, this bar goes.
const SLIM = ["order-desk", "ca-doc-bot", "clinic-desk", "gym-desk", "quote-engine", "visit-rooster", "property-bingo"];

export const dynamicParams = false;

export function generateStaticParams() {
  return demos.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/demos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const demo = demos.find((d) => d.slug === slug);
  return { title: demo?.title, description: demo?.pain };
}

export default async function DemoPage({ params }: PageProps<"/demos/[slug]">) {
  if (standaloneDemo) redirect("/");
  const { slug } = await params;
  const demo = demos.find((d) => d.slug === slug);
  if (!demo) notFound();
  return (
    <>
      {!SLIM.includes(slug) && <nav aria-label="Portfolio" className="bg-ink px-4 text-white lg:px-8 print:hidden">
        <div className="mx-auto flex max-w-[120rem] items-center justify-between gap-4 text-sm font-semibold">
          <Link href={`/apps/${slug}`} className="flex min-h-11 items-center gap-2 hover:underline"><ArrowLeft aria-hidden className="size-4" />About {demo.title}</Link>
          <Link href={`/apps/${slug}#talk`} className="flex min-h-11 items-center text-right underline underline-offset-4 hover:decoration-2">Get this for your business</Link>
        </div>
      </nav>}
      <DemoApp slug={slug} />
    </>
  );
}
