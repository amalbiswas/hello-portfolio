import { addDays } from "../../shared/format.ts";
import type { Bill } from "./bills.ts";
import { BILLS, FILINGS, type Filing } from "./config.ts";
import { SEEDS } from "./samples.ts";

export type Upload = { doc: string; file: string; size: number; at: string; /** Only for photos of purchase bills. */ bill?: Bill };
export type Client = { id: string; name: string; gstin: string; period: string; filing: Filing; uploads: Upload[]; filed: boolean; /** The day the last reminder was opened. */ remindedOn?: string };
export type Status = "Pending" | "Overdue" | "Received" | "Filed";

/** Moves a YYYY-MM period by whole months. */
export function shiftMonth(period: string, by: number): string {
  const [year, month] = period.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + by, 1)).toISOString().slice(0, 7);
}

export function periodLabel(period: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${period}-01T00:00:00Z`));
}

/** Until the 20th, firms are still filing last month's returns. */
export function workingPeriod(today: string): string {
  const month = today.slice(0, 7);
  return Number(today.slice(8)) <= 20 ? shiftMonth(month, -1) : month;
}

/** shortcut: standard due dates only, add a dates table when extensions or quarterly filers matter. */
export function dueDate(filing: Filing, period: string): string {
  if (filing === "ITR") {
    const year = Number(period.slice(0, 4)) + (Number(period.slice(5)) > 10 ? 1 : 0);
    return `${year}-10-31`;
  }
  return `${shiftMonth(period, 1)}-${filing === "GSTR-1" ? 11 : 20}`;
}

export function nextGstDue(today: string): { filing: Filing; date: string; days: number } {
  const month = today.slice(0, 7);
  const [filing, date] = ([
    ["GSTR-1", `${month}-11`], ["GSTR-3B", `${month}-20`], ["GSTR-1", `${shiftMonth(month, 1)}-11`],
  ] as [Filing, string][]).find(([, d]) => d >= today)!;
  return { filing, date, days: Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000) };
}

export function missingDocs(client: Client): string[] {
  return FILINGS[client.filing].filter((doc) => !client.uploads.some((u) => u.doc === doc));
}

export function statusOf(client: Client, today: string): Status {
  if (client.filed) return "Filed";
  if (missingDocs(client).length === 0) return "Received";
  return dueDate(client.filing, client.period) < today ? "Overdue" : "Pending";
}

export function chaseMessage(client: Client, firm: string, link: string): string {
  const [year, month, day] = dueDate(client.filing, client.period).split("-");
  return (
    `Hello ${client.name}, this is a reminder from ${firm}. For your ${periodLabel(client.period)} ${client.filing}, ` +
    `we still need: ${missingDocs(client).join(", ")}. The due date is ${day}/${month}/${year}. ` +
    `Please upload them here: ${link}`
  );
}

export function fileSize(bytes: number): string {
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** Made-up clients. "have" counts how many of the needed papers have arrived. */
export function sampleClients(today: string): Client[] {
  const latest = workingPeriod(today);
  const people: [string, string, Filing, number, boolean][] = [
    ["Sharma Engineering", "19BBBBB1111B1ZK", "GSTR-3B", 1, false],
    ["Demo Textiles", "19CCCCC2222C1Z5", "GSTR-1", 0, false],
    ["Sample Foods", "19DDDDD3333D1ZQ", "GSTR-3B", 3, false],
    ["Example Traders", "19EEEEE4444E1ZB", "GSTR-1", 2, true],
    ["Demo Auto Parts", "19FFFFF5555F1ZW", "GSTR-3B", 2, false],
    ["Sample Pharma", "19GGGGG6666G1ZH", "GSTR-1", 2, false],
    ["Example Builders", "19HHHHH7777H1Z2", "ITR", 1, false],
    ["Demo Stationers", "19JJJJJ8888J1ZB", "GSTR-3B", 3, true],
  ];
  return [0, 1, 2].flatMap((back) =>
    people.map(([name, gstin, filing, have, filed], i) => {
      const period = shiftMonth(latest, -back);
      const complete = back > 0 && i !== back;
      return {
        id: `c${i + 1}-${period}`, name, gstin, period, filing, filed: complete || filed, remindedOn: back === 0 && i === 1 ? addDays(today, -2) : undefined,
        uploads: FILINGS[filing].slice(0, complete ? undefined : have).flatMap((doc, n) => {
          const at = `${today}T05:15:00Z`;
          const bills = back === 0 && doc === BILLS ? SEEDS[name]?.({ name, gstin, period }) : undefined;
          return bills?.map((bill, b) => ({ doc, file: `bill-${b + 1}.jpg`, size: 96_000 + 11_000 * b, at, bill }))
            ?? [{ doc, file: `${doc.toLowerCase().replace(/ /g, "-")}-${period}.pdf`, size: 184_000 + 97_000 * n, at }];
        }),
      };
    }),
  );
}
