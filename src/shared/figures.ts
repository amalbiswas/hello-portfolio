/** What an amount can be counted in. */
export const UNITS = { rupees: 1, thousand: 1000, lakh: 100_000, crore: 10_000_000 };
export type Unit = keyof typeof UNITS;
export const isUnit = (v: unknown): v is Unit => typeof v === "string" && Object.hasOwn(UNITS, v);

/** Hindi and Bengali digits as 0 to 9, without the commas inside numbers. */
export const plainDigits = (text: string) =>
  text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6)).replace(/(\d),(?=\d)/g, "$1");

/** Whether a message really has this number, and not only as part of a longer one. */
export const hasFigure = (message: string, figure: number) => new RegExp(`(?<![\\d.])${String(figure).replace(".", "\\.")}(?!\\d|\\.\\d)`).test(plainDigits(message));
