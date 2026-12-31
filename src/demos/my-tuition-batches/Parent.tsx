import { formatDate, inr } from "@/shared/format";
import { classesOf, feeDue, monthOf, resultsOf, type School, type Student } from "./logic";
import { Register, Results } from "./parts";

/** What the parent sees. It shows facts only, never the teacher's "Needs attention" list. */
export function ParentPage({ school, student, centre, today }: { school: School; student: Student; centre: string; today: string }) {
  const batch = school.batches.find((b) => b.id === student.batchId);
  const { came, held } = monthOf(school, student, today);
  const due = feeDue(student, today);
  const payments = school.payments.filter((p) => p.studentId === student.id).toReversed();
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-3xl leading-tight break-words">{student.name}&apos;s progress</h1>
      <p className="mt-1 text-quiet">{batch?.name}, {centre}</p>
      <section aria-labelledby="came" className="card mt-5 p-5">
        <h2 id="came" className="font-semibold">Attendance in the last 30 days</h2>
        <p className="display mt-1 text-4xl leading-tight">{held ? `${came} of ${held}` : "No classes yet"}</p>
        <Register classes={classesOf(school, student.id).slice(-10)} />
      </section>
      <section aria-labelledby="tests" className="card mt-4 p-5"><h2 id="tests" className="font-semibold">Test marks</h2><Results results={resultsOf(school, student.id).slice(-5).toReversed()} /></section>
      <section aria-labelledby="fees" className="card mt-4 p-5">
        <h2 id="fees" className="font-semibold">Fees</h2>
        <p className="mt-1">{due.amount ? <><strong className="text-xl font-semibold">{inr(due.amount)} due.</strong> Pay by UPI or at the centre.</> : `Paid until ${formatDate(student.paidUntil)}`}</p>
        {payments.length > 0 && <ul className="mt-3 divide-y divide-line border-t border-line">{payments.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{formatDate(p.date)}</span><span>{inr(p.amount)} paid</span></li>)}</ul>}
      </section>
    </div>
  );
}
