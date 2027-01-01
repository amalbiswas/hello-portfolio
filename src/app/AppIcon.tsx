import { AlarmClock, Building2, CalendarCheck2, Dumbbell, FileCheck2, GraduationCap, Handshake, House, PackageCheck, ReceiptIndianRupee, Truck, UtensilsCrossed, Wrench, type LucideIcon } from "lucide-react";

/** Each app's icon, and the colours of the board its screens are shown on. */
const LOOKS: Record<string, { Icon: LucideIcon; tone: string; board: string }> = {
  "quote-engine": { Icon: ReceiptIndianRupee, tone: "bg-[#0d2340] text-[#7fdcff]", board: "bg-[#0d2340] text-white" },
  "order-desk": { Icon: PackageCheck, tone: "bg-[#1b1d1f] text-[#ffc61a]", board: "bg-[#ffc61a] text-[#1d2224]" },
  "ca-doc-bot": { Icon: FileCheck2, tone: "bg-[#14294b] text-white", board: "bg-[#f1ead6] text-[#14294b]" },
  "clinic-desk": { Icon: CalendarCheck2, tone: "bg-[#0b7566] text-white", board: "bg-[#cfe9e2] text-[#10332d]" },
  "gym-desk": { Icon: Dumbbell, tone: "bg-[#121400] text-[#c8f500]", board: "bg-[#c8f500] text-[#121400]" },
  "garage-desk": { Icon: Wrench, tone: "bg-[#20292e] text-[#f2c230]", board: "bg-[#27323a] text-white" },
  "fleet-pod": { Icon: Truck, tone: "bg-[#ea580c] text-[#18181b]", board: "bg-[#ea6a1c] text-[#18181b]" },
  "visit-rooster": { Icon: AlarmClock, tone: "bg-[#6e2149] text-white", board: "bg-[#6e2149] text-white" },
  "my-tuition-batches": { Icon: GraduationCap, tone: "bg-[#264d3f] text-white", board: "bg-[#264d3f] text-white" },
  "property-bingo": { Icon: House, tone: "bg-[#0b7253] text-white", board: "bg-[#dfe3d6] text-[#1b211e]" },
  "bistro-beep": { Icon: UtensilsCrossed, tone: "bg-[#a8432a] text-white", board: "bg-[#a8432a] text-white" },
  "lobby-hello": { Icon: Building2, tone: "bg-[#4a3f8c] text-white", board: "bg-[#dcd8ee] text-[#1f1b33]" },
  "dues-diplomat": { Icon: Handshake, tone: "bg-[#14294b] text-[#e0bf63]", board: "bg-[#14294b] text-[#f6e6bb]" },
};

export const boardOf = (slug: string) => LOOKS[slug].board;

export function AppIcon({ slug, className = "size-12" }: { slug: string; className?: string }) {
  const { Icon, tone } = LOOKS[slug];
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl ${tone} ${className}`}><Icon className="size-1/2" /></span>;
}
