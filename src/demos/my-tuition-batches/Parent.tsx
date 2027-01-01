import { formatDate, inr } from "@/shared/format";
import { classesOf, feeDue, monthOf, resultsOf, type School, type Student } from "./logic";
import { Register, Results } from "./parts";

/** What the parent sees. It shows facts only, never the teacher's "Needs attention" list. */
export function ParentPage({ school, student, centre, today, pay }: { school: School; student: Student; centre: string; today: string; pay: () => void }) {
  const batch = school.batches.find((b) => b.id === student.batchId);
  const { came, held } = monthOf(school, student, today);
  const due = feeDue(student, today);
  const payments = school.payments.filter((p) => p.studentId === student.id).toReversed();
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-center text-2xl leading-tight break-words lg:text-3xl">{student.name}&apos;s progress</h1>
      <p className="mt-1 text-center text-quiet">{batch?.name}, {centre}</p>
      <section aria-labelledby="came" className="drawn mt-5 p-4">
        <h2 id="came" className="flex justify-between gap-3 text-lg font-semibold">Attendance{held > 0 && <span>{Math.round((came / held) * 100)}%</span>}</h2>
        <p className="text-quiet">{held ? `Came to ${came} of ${held} classes in 30 days` : "No classes yet"}</p>
        <Register classes={classesOf(school, student.id).slice(-10)} />
      </section>
      <section aria-labelledby="tests" className="drawn mt-4 p-4"><h2 id="tests" className="text-lg font-semibold">Test marks</h2><Results results={resultsOf(school, student.id).slice(-5).toReversed()} /></section>
      <section aria-labelledby="fees" className="drawn mt-4 p-4">
        <h2 id="fees" className="flex justify-between gap-3 text-lg font-semibold">Fees<span className={`chip ${due.amount ? "text-warn" : "text-good"}`}>{due.amount ? "To pay" : "Paid"}</span></h2>
        {due.amount ? <div className="mt-2 flex items-center justify-between gap-3"><p><strong className="block text-xl font-semibold">{inr(due.amount)}</strong><span className="text-quiet">Due since {formatDate(student.paidUntil)}</span></p><button type="button" className="btn btn-primary" onClick={pay}>Pay by UPI</button></div> : <p className="mt-1">Paid until {formatDate(student.paidUntil)}</p>}
        {payments.length > 0 && <ul className="mt-3 divide-y divide-line border-t border-line">{payments.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{formatDate(p.date)}</span><span>{inr(p.amount)} paid</span></li>)}</ul>}
      </section>
    </div>
  );
}
