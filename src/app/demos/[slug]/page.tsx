import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DemoApp } from "@/demos/DemoApp";
import { demos, standaloneDemo } from "@/demos/registry";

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
      <nav aria-label="Portfolio" className="bg-ink px-4 text-white lg:px-8 print:hidden">
        <Link href="/" className="mx-auto flex min-h-11 max-w-[120rem] items-center gap-2 text-sm font-semibold hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          All demos
        </Link>
      </nav>
      <DemoApp slug={slug} />
    </>
  );
}
