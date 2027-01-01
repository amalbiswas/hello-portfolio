import { count } from "./logic";

export function Habits({ kept, broken, usual }: { kept: number; broken: number; usual: number | null }) {
  const promises = kept + broken === 0 ? "No promises yet" : `Kept ${kept} of ${count(kept + broken, "promise")}`;
  return <>{promises}. {usual === null ? "No bill paid in full yet." : usual === 0 ? "Usually pays on time." : `Usually pays ${count(usual, "day")} late.`}</>;
}
