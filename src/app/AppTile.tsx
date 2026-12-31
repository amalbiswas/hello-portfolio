import Image from "next/image";
import Link from "next/link";
import type { Demo } from "@/demos/registry";
import { AppIcon } from "./AppIcon";

export const TILES = "grid max-md:-mx-4 max-md:divide-y max-md:divide-line max-md:border-y max-md:border-line max-md:bg-white md:grid-cols-2 md:gap-6 lg:grid-cols-3";
export const TILE = "relative overflow-hidden bg-white md:rounded-xl md:border md:border-line md:hover:border-edge";

/** A row on a phone. Wider screens add a picture of the app's main object. */
export function AppTile({ app }: { app: Demo }) {
  return (
    <li className={`group ${TILE}`}>
      <Image src={`/shots/${app.slug}/tile.webp`} alt="" width={780} height={520} sizes="(min-width: 1024px) 400px, 50vw" className="aspect-3/2 w-full border-b border-line max-md:hidden" />
      <div className="flex gap-4 p-4 md:p-5">
        <AppIcon slug={app.slug} />
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-bold">
            <Link href={`/apps/${app.slug}`} className="group-hover:underline after:absolute after:inset-0">{app.title}</Link>
          </h3>
          <p className="text-sm text-quiet">{app.audience}</p>
          <p className="mt-1.5 leading-snug">{app.pain}</p>
        </div>
      </div>
    </li>
  );
}
