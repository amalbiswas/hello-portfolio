import { addDays, addMonths, formatDate, inr } from "../../shared/format.ts";
import { BAYS, DAMAGES, SERVICE_KM, SERVICE_MONTHS } from "./config.ts";

export const STAGES = ["Check-In", "Estimate Sent", "In Bay", "Ready", "Handed over"] as const;
export type Stage = (typeof STAGES)[number];
export type Damage = (typeof DAMAGES)[number];
export type Corner = { damage: Damage; photo: string };
/** Approved stays null until the customer answers. */
export type Item = { name: string; price: number; approved: boolean | null };
/** The token opens the estimate in the shared database. It is empty when the estimate exists on this device only. The bay is 0 once the car has gone. */
export type Job = {
  id: number; bay: number; plate: string; car: string; km: number; customer: string; phone: string;
  stage: Stage; corners: Corner[]; items: Item[]; token: string; paid: boolean; handedOver: string;
};

/** The lowest free bay, or 0 when every bay has a car. */
export function freeBay(jobs: Job[]): number {
  return Array.from({ length: BAYS }, (_, i) => i + 1).find((bay) => !jobs.some((j) => j.bay === bay)) ?? 0;
}

export function isAnswered(job: Job): boolean {
  return job.items.length > 0 && job.items.every((i) => i.approved !== null);
}

/** Leaves the job alone when the answer doesn't fit the estimate or came too late. */
export function answer(job: Job, approved: boolean[]): Job {
  if (job.stage !== "Estimate Sent" || isAnswered(job) || approved.length !== job.items.length) return job;
  return { ...job, items: job.items.map((item, i) => ({ ...item, approved: approved[i] })) };
}

export function bill(items: { price: number }[]) {
  const subtotal = items.reduce((sum, i) => sum + i.price, 0);
  const half = Math.round(subtotal * 0.09);
  return { subtotal, cgst: half, sgst: half, total: subtotal + 2 * half };
}

export function approvedItems(job: Job): Item[] {
  return job.items.filter((i) => i.approved);
}

/** Null when the job can't move yet. Sending an estimate moves it out of Check-In. */
export function nextStage(job: Job): Stage | null {
  if (job.stage === "Estimate Sent" && isAnswered(job)) return approvedItems(job).length ? "In Bay" : "Ready";
  if (job.stage === "In Bay") return "Ready";
  if (job.stage === "Ready" && (job.paid || approvedItems(job).length === 0)) return "Handed over";
  return null;
}

export function serviceDue(job: Job): string {
  return addMonths(job.handedOver, SERVICE_MONTHS);
}

export function serviceStatus(job: Job, today: string): "Overdue" | "Due soon" | "Later" {
  const due = serviceDue(job);
  return due < today ? "Overdue" : due <= addDays(today, 30) ? "Due soon" : "Later";
}

export function estimateMessage(job: Job, garage: string, link: string): string {
  return `Hello ${job.customer}, the repair estimate for your ${job.car} (${job.plate}) from ${garage} is ready. Please choose what you want done here: ${link}`;
}

export function readyMessage(job: Job, garage: string, upi: string): string {
  const items = approvedItems(job);
  const start = `Hello ${job.customer}, your ${job.car} (${job.plate}) is ready for pickup at ${garage}.`;
  if (!items.length) return `${start} There is nothing to pay.`;
  const lines = items.map((i) => `- ${i.name}: ${inr(i.price)}`).join("\n");
  return `${start}\n\n${lines}\nTotal with GST: ${inr(bill(items).total)}${job.paid ? " (paid)" : `\nPay by UPI: ${upi}`}`;
}

export function serviceMessage(job: Job, garage: string): string {
  const deferred = job.items.filter((i) => i.approved === false).map((i) => i.name);
  return (
    `Hello ${job.customer}, your ${job.car} (${job.plate}) is due for service by ${formatDate(serviceDue(job))} or at ${(job.km + SERVICE_KM).toLocaleString("en-IN")} km.` +
    `${deferred.length ? ` Last time you deferred: ${deferred.join(", ")}.` : ""} Reply to book a time at ${garage}.`
  );
}

/** Made-up cars. "00" is not a real district code, so no plate belongs to anyone. */
export function sampleJobs(today: string): Job[] {
  const rows: [string, string, number, string, Stage, Damage[], [string, number, boolean | null][], boolean, number | null][] = [
    ["WB 00 AB 1204", "Maruti Swift", 42150, "Arjun", "Check-In", ["Scratch", "None", "None", "Dent"], [], false, null],
    ["WB 00 K 7731", "Hyundai i20", 61800, "Priya", "Estimate Sent", ["None", "Dent", "None", "None"],
      [["Full service with oil change", 3500, null], ["Front brake pads", 2400, null], ["Dent repair and paint, one panel", 3200, null], ["Wiper blades", 650, null]], false, null],
    ["WB 00 CD 0456", "Tata Nexon", 28400, "Sameer", "In Bay", ["None", "None", "Crack", "None"],
      [["Clutch plate set", 7800, true], ["AC gas refill", 1800, false]], false, null],
    ["WB 00 M 9023", "Toyota Innova", 98700, "Nisha", "Ready", ["Scratch", "Scratch", "None", "None"],
      [["Full service with oil change", 3500, true], ["Battery", 5200, true]], false, null],
    ["WB 00 P 3318", "Honda City", 54200, "Vikram", "Handed over", ["None", "None", "None", "None"], [["Full service with oil change", 3500, true], ["Front brake pads", 2400, false]], true, -200],
    ["WB 00 EF 6640", "Maruti Baleno", 33900, "Ayesha", "Handed over", ["None", "None", "None", "Scratch"], [["Full service with oil change", 3500, true]], true, -172],
    ["WB 00 R 5087", "Mahindra XUV700", 19600, "Rohan", "Handed over", ["None", "None", "None", "None"], [["Wheel alignment and balancing", 1200, true]], true, -20],
  ];
  return rows.map(([plate, car, km, customer, stage, damage, items, paid, days], i) => ({
    id: i + 1, bay: days === null ? i + 1 : 0, plate, car, km, customer, phone: "", stage, paid, token: "",
    corners: damage.map((d) => ({ damage: d, photo: "" })),
    items: items.map(([name, price, approved]) => ({ name, price, approved })),
    handedOver: days === null ? "" : addDays(today, days),
  }));
}
