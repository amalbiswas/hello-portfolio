import type { Metadata } from "next";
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
  return <DemoApp slug={slug} />;
}
