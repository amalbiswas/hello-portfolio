import type { ReactNode } from "react";
import { PaperStack } from "@/shared/ui/PaperStack";

/** The shipping label stuck on a carton. */
export function CartonLabel({ item, detail, ready, missing, children }: {
  item: string;
  detail: string;
  ready: number;
  missing: number;
  children?: ReactNode;
}) {
  return (
    <span className="mt-8 block bg-white p-3 text-[#1d2224]">
      <strong className="block leading-tight font-extrabold break-words">{item}</strong>
      <span className="mt-1 block text-sm break-words text-[#50595d]">{detail}</span>
      {children}
      <span className="mt-2 flex flex-wrap items-center gap-2 border-t border-dashed border-[#879196] pt-2 text-sm font-semibold">
        <PaperStack ready={ready} missing={missing} />
        {missing ? `${missing} missing` : "Papers ready"}
      </span>
    </span>
  );
}
