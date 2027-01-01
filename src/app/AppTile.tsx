import Image from "next/image";
import Link from "next/link";
import type { Demo } from "@/demos/registry";
import { boardOf } from "./AppIcon";

export const TILES = "grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3";
export const TILE = "relative overflow-hidden rounded-2xl";

/** A dark phone edge. The picture inside it is one of public/shots. */
export const PHONE = "overflow-hidden border-[#0c0f14] bg-[#0c0f14]";

/** The app's own colours and its first screen. Side by side on a phone, and one above the other on wider screens. */
export function AppTile({ app }: { app: Demo }) {
  return (
    <li className={`group flex justify-between gap-4 pl-5 md:flex-col md:px-6 ${TILE} ${boardOf(app.slug)}`}>
      <div className="min-w-0 flex-1 py-5 md:flex-none md:pt-6 md:pb-0">
        <h3 className="text-xl leading-tight font-bold md:text-2xl">
          <Link href={`/apps/${app.slug}`} className="group-hover:underline after:absolute after:inset-0">{app.title}</Link>
        </h3>
        <p className="text-sm md:text-base">{app.audience}</p>
        <p className="mt-2.5 leading-snug md:min-h-[4.125rem]">{app.pain}</p>
      </div>
      <div className={`mt-6 mr-4 max-h-56 w-[36%] max-w-44 shrink-0 self-end rounded-t-2xl border-4 border-b-0 md:mx-auto md:mt-0 md:max-h-80 md:w-60 md:max-w-none md:rounded-t-3xl md:border-[6px] md:border-b-0 ${PHONE}`}>
        <Image src={`/shots/${app.slug}/phone.webp`} alt="" width={780} height={1560} sizes="(min-width: 768px) 240px, 36vw" className="w-full rounded-t-xl md:rounded-t-[1.1rem]" />
      </div>
    </li>
  );
}
