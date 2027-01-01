import { addDays, addMonths, formatDate, inr } from "../../shared/format.ts";
import { indianMobile } from "../../shared/whatsapp.ts";
import { RULES } from "./config.ts";

export type Batch = { id: number; name: string; days: number[]; time: string; fee: number };
export type Student = { id: number; name: string; phone: string; batchId: number; fee: number; paidUntil: string; spokenOn: string };
export type Session = { batchId: number; date: string; present: number[]; absent: number[]; /** Of those present, who came late. */ late?: number[] };
export type Test = { id: number; batchId: number; name: string; date: string; max: number; marks: { studentId: number; score: number }[] };
export type Payment = { id: number; studentId: number; date: string; amount: number };
export type School = { batches: Batch[]; students: Student[]; sessions: Session[]; tests: Test[]; payments: Payment[] };
export type Reason = { kind: "Attendance" | "Marks" | "Fee"; text: string };

export const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((item) => item.id)) + 1;
export const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const byName = (a: Student, b: Student) => a.name.localeCompare(b.name);
export const inBatch = (school: School, batchId: number) => school.students.filter((s) => s.batchId === batchId).toSorted(byName);

/** Classes this student was marked for, oldest first. */
export function classesOf(school: School, id: number): { date: string; here: boolean }[] {
  return school.sessions
    .filter((s) => s.present.includes(id) || s.absent.includes(id))
    .map((s) => ({ date: s.date, here: s.present.includes(id) }))
    .toSorted((a, b) => a.date.localeCompare(b.date));
}

export const average = (test: Test) =>
  test.marks.length ? Math.round((test.marks.reduce((sum, m) => sum + m.score, 0) / test.marks.length / test.max) * 100) : null;

/** Tests this student sat, oldest first, as percentages. */
export function resultsOf(school: School, id: number) {
  return school.tests
    .toSorted((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
    .flatMap((test) => {
      const mark = test.marks.find((m) => m.studentId === id);
      return mark ? [{ test, score: mark.score, percent: Math.round((mark.score / test.max) * 100), average: average(test) ?? 0 }] : [];
    });
}

/** Unpaid months add up. A fee is due the day after `paidUntil`. */
export function feeDue(student: Student, today: string) {
  let months = 0;
  while (addMonths(student.paidUntil, months) < today) months++;
  return { months, amount: months * student.fee, days: Math.max(0, daysBetween(student.paidUntil, today)) };
}

export function pay(school: School, id: number, today: string): School {
  const student = school.students.find((s) => s.id === id);
  if (!student) return school;
  const { months, amount } = feeDue(student, today);
  if (!months) return school;
  return {
    ...school,
    students: school.students.map((s) => (s === student ? { ...s, paidUntil: addMonths(s.paidUntil, months) } : s)),
    payments: [...school.payments, { id: nextId(school.payments), studentId: id, date: today, amount }],
  };
}

/** Why this student may be about to leave. Every reason can be checked in the records. */
export function reasons(school: School, student: Student, today: string): Reason[] {
  const found: Reason[] = [];
  const recent = classesOf(school, student.id).slice(-RULES.recent);
  const came = recent.filter((c) => c.here).length;
  const missed = recent.length - 1 - recent.findLastIndex((c) => c.here);
  if (missed >= RULES.absences) found.push({ kind: "Attendance", text: `Absent for the last ${missed} classes` });
  else if (recent.length >= RULES.fewest && came / recent.length < RULES.attendance) found.push({ kind: "Attendance", text: `Came to ${came} of the last ${recent.length} classes` });

  const results = resultsOf(school, student.id);
  const last = results.at(-1);
  const before = results.slice(-4, -1);
  if (last && before.length) {
    const usual = Math.round(before.reduce((sum, r) => sum + r.percent, 0) / before.length);
    if (usual - last.percent >= RULES.drop) found.push({ kind: "Marks", text: `Marks fell from ${usual}% to ${last.percent}%` });
  }

  const { days } = feeDue(student, today);
  if (days > RULES.feeDays) found.push({ kind: "Fee", text: `Fee is ${days} days late` });
  return found;
}

export function needsAttention(school: School, today: string): { student: Student; reasons: Reason[] }[] {
  return school.students
    .filter((s) => !s.spokenOn || daysBetween(s.spokenOn, today) >= RULES.quiet)
    .map((student) => ({ student, reasons: reasons(school, student, today) }))
    .filter((s) => s.reasons.length > 0)
    .toSorted((a, b) => b.reasons.length - a.reasons.length || byName(a.student, b.student));
}

/** The seven days, Monday first, of the week a day falls in. */
export const weekOf = (day: string) => Array.from({ length: 7 }, (_, i) => addDays(day, i - ((weekday(day) + 6) % 7)));

/** The class to mark: one that has started and isn't saved yet, or else the next to start. */
export function classToMark(school: School, date: string, now: string): Batch | undefined {
  const classes = school.batches.filter((b) => b.days.includes(weekday(date))).toSorted((a, b) => a.time.localeCompare(b.time));
  const left = classes.filter((b) => !school.sessions.some((s) => s.batchId === b.id && s.date === date));
  return left.findLast((b) => b.time <= now) ?? left[0] ?? classes[0] ?? school.batches[0];
}

/** Marks the whole batch. Someone who has since moved to another batch keeps their record. */
export function saveAttendance(school: School, batchId: number, date: string, absent: number[], late: number[] = []): School {
  const ids = inBatch(school, batchId).map((s) => s.id);
  const old = school.sessions.find((s) => s.batchId === batchId && s.date === date);
  const moved = (list: number[] = []) => list.filter((id) => !ids.includes(id));
  return {
    ...school,
    sessions: [
      ...school.sessions.filter((s) => s !== old),
      { batchId, date, present: [...moved(old?.present), ...ids.filter((id) => !absent.includes(id))], absent: [...moved(old?.absent), ...ids.filter((id) => absent.includes(id))], ...(late.length || old?.late ? { late: [...moved(old?.late), ...late] } : {}) },
    ],
  };
}

/** Reads one student per line: a name, then a phone number if there is one. */
export function readStudents(text: string): { students: { name: string; phone: string }[]; problems: string[] } {
  const students: { name: string; phone: string }[] = [];
  const problems: string[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [, name, number] = /^(.*?)[\s,;:-]*((?:\+|\d)[\d\s-]*)?$/.exec(line)!;
    const phone = number ? indianMobile(number) : "";
    if (!name || name.length > 60) problems.push(`"${line.slice(0, 40)}" needs a name of up to 60 letters`);
    else if (number && !phone) problems.push(`${name}'s number isn't a 10-digit mobile number`);
    else students.push({ name, phone });
  }
  return { students, problems };
}

/** New students owe their first month from today. */
export function addStudents(school: School, batch: Batch, people: { name: string; phone: string }[], today: string): School {
  const first = nextId(school.students);
  return { ...school, students: [...school.students, ...people.map((p, i) => ({ ...p, id: first + i, batchId: batch.id, fee: batch.fee, paidUntil: addDays(today, -1), spokenOn: "" }))] };
}

/** Clears the records too, so a later student can't inherit them. */
export function removeStudent(school: School, id: number): School {
  const others = (list: number[]) => list.filter((i) => i !== id);
  return {
    ...school,
    students: school.students.filter((s) => s.id !== id),
    sessions: school.sessions.map((s) => ({ ...s, present: others(s.present), absent: others(s.absent), ...(s.late && { late: others(s.late) }) })),
    tests: school.tests.map((t) => ({ ...t, marks: t.marks.filter((m) => m.studentId !== id) })),
    payments: school.payments.filter((p) => p.studentId !== id),
  };
}

const hello = (centre: string) => `Hello, this is ${centre}.`;

export const absentMessage = (student: Student, batch: string, date: string, centre: string) =>
  `${hello(centre)} ${student.name} was absent from ${batch} on ${formatDate(date)}. Is everything all right? Please let us know if there is a problem.`;

export function feeMessage(student: Student, today: string, centre: string): string {
  const { months, amount } = feeDue(student, today);
  return `${hello(centre)} ${inr(amount)} is due for ${student.name}'s tuition (${months} ${months === 1 ? "month" : "months"}). You can pay by UPI or at the centre. Please ignore this if you have already paid.`;
}

/** Leaves the fee out when there is something about the student to talk about. */
export function concernMessage(student: Student, found: Reason[], today: string, centre: string): string {
  const facts = found.filter((r) => r.kind !== "Fee").map((r) => r.text[0].toLowerCase() + r.text.slice(1));
  if (!facts.length) return feeMessage(student, today, centre);
  return `${hello(centre)} We would like to help ${student.name}. We noticed: ${facts.join(", and ")}. Could we talk for five minutes today?`;
}

export function monthOf(school: School, student: Student, today: string) {
  const since = addDays(today, -30);
  const classes = classesOf(school, student.id).filter((c) => c.date > since);
  return { came: classes.filter((c) => c.here).length, held: classes.length, results: resultsOf(school, student.id).filter((r) => r.test.date > since) };
}

export function progressNote(school: School, student: Student, today: string, centre: string): string {
  const { came, held, results } = monthOf(school, student, today);
  const lines = [
    `${hello(centre)} Here is ${student.name}'s progress for the last 30 days.`,
    held ? `Attendance: ${came} of ${held} classes` : "",
    ...results.map((r) => `${r.test.name}: ${r.score} out of ${r.test.max} (batch average ${r.average}%)`),
    "Please reply if you would like to talk.",
  ];
  return lines.filter(Boolean).join("\n");
}

/** Made-up students. The first two batches always meet today, so the demo has a class to mark. */
export function sampleSchool(today: string): School {
  const day = weekday(today);
  const days = (...after: number[]) => after.map((d) => (day + d) % 7).toSorted((a, b) => a - b);
  const batches: Batch[] = [
    { id: 1, name: "Class 10 Maths", days: days(0, 2, 4), time: "16:00", fee: 1500 },
    { id: 2, name: "Class 12 Physics", days: days(0, 3, 5), time: "18:00", fee: 2000 },
    { id: 3, name: "Spoken English", days: days(1, 3, 6), time: "10:00", fee: 900 },
  ];
  // Name, batch, days until the fee runs out, classes missed (1 is the latest), and test percentages.
  const people: [string, number, number, number[], number[]][] = [
    ["Aarav", 1, 12, [], [72, 78, 81]], ["Bhavna", 1, -16, [1, 2, 3], [74, 70, 48]], ["Chirag", 1, 5, [4], [55, 61, 66]], ["Diya", 1, 20, [], [88, 91, 94]],
    ["Farhan", 1, -3, [6], [64, 60, 63]], ["Gauri", 1, 9, [1, 2], [69, 72, 70]], ["Harsh", 1, 17, [], [45, 52, 58]], ["Ishita", 1, 2, [7], [83, 79, 62]],
    ["Jatin", 1, 24, [3], [58, 57, 60]],
    ["Kiran", 2, 11, [], [66, 71, 74]], ["Lavanya", 2, -40, [2, 4, 5], [61, 58, 55]], ["Manav", 2, 6, [5], [77, 80, 79]], ["Neha", 2, 14, [], [92, 89, 93]],
    ["Omkar", 2, -5, [3], [49, 55, 57]], ["Pooja", 2, 21, [], [71, 68, 73]], ["Rehan", 2, 3, [8], [80, 76, 78]],
    ["Sana", 3, 8, [], [70, 75]], ["Tarun", 3, -11, [4], [62, 64]], ["Uma", 3, 19, [], [81, 84]], ["Varun", 3, 1, [2], [57, 63]], ["Yusuf", 3, 26, [], [74, 72]],
  ];
  const students = people.map(([name, batchId, left], i): Student => ({ id: i + 1, name, phone: "", batchId, fee: batches[batchId - 1].fee, paidUntil: addDays(today, left), spokenOn: "" }));
  const sessions = batches.flatMap((batch) => {
    const held = Array.from({ length: 34 }, (_, i) => addDays(today, -1 - i)).filter((d) => batch.days.includes(weekday(d)));
    return held.map((date, i): Session => {
      const missed = (s: Student) => people[s.id - 1][3].includes(i + 1);
      const mine = students.filter((s) => s.batchId === batch.id);
      return { batchId: batch.id, date, present: mine.filter((s) => !missed(s)).map((s) => s.id), absent: mine.filter(missed).map((s) => s.id) };
    });
  });
  const papers: [number, string, number, number][] = [
    [1, "Algebra", 40, 50], [1, "Triangles", 24, 50], [1, "Trigonometry", 5, 50], [2, "Electrostatics", 38, 100], [2, "Current", 20, 100], [2, "Magnetism", 6, 100],
    [3, "Speaking 1", 22, 20], [3, "Speaking 2", 4, 20],
  ];
  const tests = papers.map(([batchId, name, ago, max], i): Test => {
    const turn = papers.slice(0, i).filter((p) => p[0] === batchId).length;
    return { id: i + 1, batchId, name, date: addDays(today, -ago), max, marks: students.filter((s) => s.batchId === batchId).map((s) => ({ studentId: s.id, score: Math.round((people[s.id - 1][4][turn] * max) / 100) })) };
  });
  const payments = students.filter((s) => s.paidUntil > today).map((s, i): Payment => ({ id: i + 1, studentId: s.id, date: addMonths(s.paidUntil, -1), amount: s.fee }));
  return { batches, students, sessions, tests, payments };
}
