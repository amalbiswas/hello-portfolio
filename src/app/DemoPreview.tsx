import { Stamp } from "@/demos/ca-doc-bot/parts";
import { Arch } from "@/demos/clinic-desk/parts";
import type { Status } from "@/demos/clinic-desk/logic";
import { CarMap, Plate } from "@/demos/garage-desk/parts";
import { Barbell } from "@/demos/gym-desk/parts";
import { CartonLabel } from "@/demos/order-desk/parts";
import { PartDrawing } from "@/demos/quote-engine/parts";
import "@/demos/ca-doc-bot/theme.css";
import "@/demos/clinic-desk/theme.css";
import "@/demos/garage-desk/theme.css";
import "@/demos/gym-desk/theme.css";
import "@/demos/order-desk/theme.css";
import "@/demos/quote-engine/theme.css";

/** The home page shows each demo's own drawings, so a preview always matches its app. */
function Quote() {
  return (
    <div className="grid h-full grid-cols-2 place-items-center gap-4 p-6 text-white">
      {["Flange", "Shaft", "Bracket", "Laser"].map((part) => <PartDrawing key={part} name={part} className="h-full max-h-28 w-full" />)}
    </div>
  );
}

function Orders() {
  return (
    <div className="flex h-full flex-col justify-end">
      <div className="flex items-end gap-3 px-4">
        <div className="carton min-w-0 flex-1 p-2"><CartonLabel item="Steel brackets" detail="500 pcs" ready={3} missing={2} /></div>
        <div className="carton min-w-0 flex-1 p-2"><CartonLabel item="Roller housings" detail="120 pcs" ready={5} missing={0} /></div>
      </div>
      <div className="belt" />
    </div>
  );
}

function Documents() {
  return (
    <div className="h-full px-6 pt-8">
      <div className="ledger h-full pt-2 pr-4 pl-8">
        {([["Demo Textiles", "Pending"], ["Sample Foods", "Received"], ["Example Traders", "Filed"], ["Sample Pharma", "Filed"]] as const).map(([name, status]) => (
          <p key={name} className="flex items-center justify-between gap-3 border-b border-line py-3 font-semibold">{name}<Stamp status={status} /></p>
        ))}
      </div>
    </div>
  );
}

const DAY: (Status | "Free")[] = ["Completed", "Completed", "Completed", "No-show", "Arrived", "Arrived", "Booked", "Booked", "Free", "Booked", "Booked", "Free", "Free", "Booked", "Free", "Free"];

function Clinic() {
  return (
    <div className="mx-auto h-full w-72 pt-5">
      <Arch status={(i) => DAY[i]}><span className="text-2xl leading-none font-extrabold">11:30 AM</span><span className="font-bold">Next patient</span></Arch>
    </div>
  );
}

function Gym() {
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6">
      {[["6 AM", 5], ["7 AM", 12], ["6 PM", 9]].map(([time, taken]) => (
        <div key={time} className="grid grid-cols-[3.5rem_1fr] items-center gap-2 text-lg font-extrabold">{time}<Barbell taken={Number(taken)} places={12} /></div>
      ))}
    </div>
  );
}

function Garage() {
  return (
    <div className="floor grid h-full grid-cols-3 gap-3 px-5 pt-6">
      {[["WB 1234", 1], ["WB 7731", 3], ["WB 0456", 5]].map(([plate, paint], i) => (
        <div key={plate} className="bay grid content-center justify-items-center gap-3 py-3">
          <CarMap damage={["None", i ? "None" : "Scratch", "None", i === 1 ? "Dent" : "None"]} paint={Number(paint)} className="h-36" />
          <span className="max-sm:hidden"><Plate>{String(plate)}</Plate></span>
        </div>
      ))}
    </div>
  );
}

const previews: Record<string, () => React.JSX.Element> = {
  "quote-engine": Quote,
  "order-desk": Orders,
  "ca-doc-bot": Documents,
  "clinic-desk": Clinic,
  "gym-desk": Gym,
  "garage-desk": Garage,
};

export function DemoPreview({ slug }: { slug: string }) {
  const Preview = previews[slug];
  return <div aria-hidden data-trade={slug} className="h-72 overflow-hidden bg-canvas text-ink"><Preview /></div>;
}
