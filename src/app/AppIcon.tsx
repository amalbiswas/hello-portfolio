import { AlarmClock, Building2, CalendarCheck2, Dumbbell, FileCheck2, GraduationCap, Handshake, House, PackageCheck, ReceiptIndianRupee, Truck, UtensilsCrossed, Wrench, type LucideIcon } from "lucide-react";

/** Each app's icon, with its own colour on the main page and its own page. */
const LOOKS: Record<string, { Icon: LucideIcon; tone: string }> = {
  "quote-engine": { Icon: ReceiptIndianRupee, tone: "bg-[#1d4ed8] text-white" },
  "order-desk": { Icon: PackageCheck, tone: "bg-[#ffc61a] text-[#1d2224]" },
  "ca-doc-bot": { Icon: FileCheck2, tone: "bg-[#065f46] text-white" },
  "clinic-desk": { Icon: CalendarCheck2, tone: "bg-[#0b6e74] text-white" },
  "gym-desk": { Icon: Dumbbell, tone: "bg-[#17181b] text-[#ffcf1f]" },
  "garage-desk": { Icon: Wrench, tone: "bg-[#20292e] text-white" },
  "fleet-pod": { Icon: Truck, tone: "bg-[#ea580c] text-[#18181b]" },
  "visit-rooster": { Icon: AlarmClock, tone: "bg-[#7a1f4b] text-white" },
  "my-tuition-batches": { Icon: GraduationCap, tone: "bg-[#075985] text-white" },
  "property-bingo": { Icon: House, tone: "bg-[#2c6e2f] text-white" },
  "bistro-beep": { Icon: UtensilsCrossed, tone: "bg-[#b42318] text-white" },
  "lobby-hello": { Icon: Building2, tone: "bg-[#4a3f8c] text-white" },
  "dues-diplomat": { Icon: Handshake, tone: "bg-[#5b4331] text-white" },
};

export const toneOf = (slug: string) => LOOKS[slug].tone;

export function AppIcon({ slug, className = "size-12" }: { slug: string; className?: string }) {
  const { Icon, tone } = LOOKS[slug];
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl ${tone} ${className}`}><Icon className="size-1/2" /></span>;
}
