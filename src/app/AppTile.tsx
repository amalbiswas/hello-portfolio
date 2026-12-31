import Image from "next/image";
import Link from "next/link";
import type { Demo } from "@/demos/registry";
import { AppIcon, toneOf } from "./AppIcon";

export function AppTile({ app, className = "" }: { app: Demo; className?: string }) {
  return (
    <li className={`group relative flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-shadow hover:shadow-lg hover:shadow-slate-900/10 ${className}`}>
      <div className={`relative aspect-[16/10] overflow-hidden ${toneOf(app.slug)}`}>
        <p className="p-5 pr-8 text-xl leading-tight font-bold text-balance">{app.banner}</p>
        <Image
          src={`/shots/${app.slug}/laptop.webp`} alt="" width={1280} height={800} sizes="(min-width: 1280px) 420px, (min-width: 768px) 50vw, 100vw"
          className="absolute top-[42%] left-5 w-[calc(100%-1.25rem)] rounded-tl-md shadow-xl shadow-black/30"
        />
      </div>
      <div className="flex flex-1 items-start gap-4 p-5">
        <AppIcon slug={app.slug} />
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-bold">
            <Link href={`/apps/${app.slug}`} className="group-hover:underline after:absolute after:inset-0">{app.title}</Link>
          </h3>
          <p className="text-sm text-quiet">{app.audience}</p>
          <p className="mt-2">{app.pain}</p>
        </div>
      </div>
    </li>
  );
}
