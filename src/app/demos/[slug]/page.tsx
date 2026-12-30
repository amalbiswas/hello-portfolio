import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { demos, standaloneDemo } from "@/demos/registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return demos.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/demos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const demo = demos.find((d) => d.slug === slug);
  return { title: demo?.title, description: demo?.tagline };
}

export default async function DemoPage({ params }: PageProps<"/demos/[slug]">) {
  if (standaloneDemo) redirect("/");
  const { slug } = await params;
  const demo = demos.find((d) => d.slug === slug);
  if (!demo) notFound();
  return (
    <>
      <nav className="bg-ink px-4 text-white">
        <Link href="/" className="mx-auto flex min-h-11 max-w-5xl items-center underline underline-offset-4">
          See all demos
        </Link>
      </nav>
      <demo.App />
    </>
  );
}
