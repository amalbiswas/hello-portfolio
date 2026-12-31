import type { ReactNode } from "react";
import { PaperStack } from "@/shared/ui/PaperStack";

export function OrderCard({ item, detail, ready, missing, children }: {
  item: string;
  detail: string;
  ready: number;
  missing: number;
  children?: ReactNode;
}) {
  return (
    <>
      <strong className="block leading-tight font-bold break-words">{item}</strong>
      <span className="mt-1 block text-sm break-words text-quiet">{detail}</span>
      {children}
      <span className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-2.5 text-sm font-semibold">
        <PaperStack ready={ready} missing={missing} />
        {missing ? `${missing} missing` : "Papers ready"}
      </span>
    </>
  );
}
