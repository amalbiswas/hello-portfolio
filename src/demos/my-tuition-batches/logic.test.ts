import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "../../shared/format.ts";
import { addStudents, classesOf, classToMark, concernMessage, feeDue, needsAttention, pay, progressNote, readStudents, reasons, removeStudent, sampleSchool, saveAttendance, weekday, weekOf, type School } from "./logic.ts";

const TODAY = "2027-01-31";
const batch = { id: 1, name: "Maths", days: [1], time: "16:00", fee: 1000 };
const empty: School = { batches: [batch], students: [], sessions: [], tests: [], payments: [] };
const two = addStudents(empty, batch, [{ name: "Asha", phone: "" }, { name: "Bala", phone: "" }], TODAY);
/** Asha's classes as a row of ticks and crosses, oldest first. */
const attend = (row: string, school = two) => [...row].reduce((s, c, i) => saveAttendance(s, 1, addDays("2027-01-01", i), c === "x" ? [1] : []), school);
const why = (school: School, today = "2027-01-31") => reasons(school, school.students[0], today).map((r) => r.text);

test("the samples have classes today and each kind of warning, on any weekday", () => {
  for (let i = 0; i < 7; i++) {
    const today = addDays(TODAY, i);
    const school = sampleSchool(today);
    assert.equal(school.batches.filter((b) => b.days.includes(weekday(today))).length, 2);
    const list = needsAttention(school, today);
    assert.equal(list[0].student.name, "Bhavna");
    assert.equal(list[0].reasons.length, 3);
    assert.equal(new Set(list.flatMap((l) => l.reasons.map((r) => r.kind))).size, 3);
    assert.ok(list.length >= 5 && list.length <= 8, String(list.length));
  }
});

test("attendance warnings need two absences in a row, or a poor recent record", () => {
  assert.deepEqual(why(attend("x")), []);
  assert.deepEqual(why(attend("xx")), ["Absent for the last 2 classes"]);
  assert.deepEqual(why(attend("..x")), []);
  assert.deepEqual(why(attend("..xxx")), ["Absent for the last 3 classes"]);
  assert.deepEqual(why(attend("x.x.")), ["Came to 2 of the last 4 classes"]);
  assert.deepEqual(why(attend("xxxxx........")), []);
});

test("marks are compared with the tests before", () => {
  const sit = (...scores: number[]): School => ({ ...two, tests: scores.map((score, i) => ({ id: i + 1, batchId: 1, name: `T${i}`, date: addDays("2027-01-01", i), max: 50, marks: [{ studentId: 1, score }] })) });
  assert.deepEqual(why(sit(20)), []);
  assert.deepEqual(why(sit(40, 33)), []);
  assert.deepEqual(why(sit(40, 32)), ["Marks fell from 80% to 64%"]);
  assert.deepEqual(why(sit(0, 0)), []);
});

test("unpaid months add up, and paying clears them", () => {
  const [asha] = two.students;
  assert.deepEqual(feeDue(asha, TODAY), { months: 1, amount: 1000, days: 1 });
  assert.equal(feeDue(asha, "2027-03-01").months, 2);
  assert.deepEqual(why(two, "2027-02-06"), []);
  assert.deepEqual(why(two, "2027-02-07"), ["Fee is 8 days late"]);
  const paid = pay(two, 1, "2027-03-01");
  assert.equal(feeDue(paid.students[0], "2027-03-01").amount, 0);
  assert.deepEqual(paid.payments.map((p) => p.amount), [2000]);
  assert.equal(pay(paid, 1, "2027-03-01"), paid);
});

test("a parent who has been spoken to is left alone for a week", () => {
  const spoken = { ...attend("xx"), students: two.students.map((s) => ({ ...s, spokenOn: TODAY })) };
  assert.equal(needsAttention(spoken, "2027-02-06").length, 0);
  assert.equal(needsAttention(spoken, "2027-02-07")[0].student.name, "Asha");
});

test("marking a day again replaces it, and moved or removed students are handled", () => {
  const once = saveAttendance(two, 1, TODAY, [1, 2]);
  const again = saveAttendance(once, 1, TODAY, [2]);
  assert.deepEqual(again.sessions, [{ batchId: 1, date: TODAY, present: [1], absent: [2] }]);
  const moved = { ...again, students: again.students.map((s) => (s.id === 2 ? { ...s, batchId: 9 } : s)) };
  assert.deepEqual(classesOf(saveAttendance(moved, 1, TODAY, [1]), 2), [{ date: TODAY, here: false }]);
  const added = addStudents(removeStudent(again, 2), batch, [{ name: "Chitra", phone: "" }], TODAY);
  assert.deepEqual([added.students[1].id, classesOf(added, 2).length], [2, 0]);
});

test("a pasted list becomes students, and bad lines are named", () => {
  assert.deepEqual(readStudents("Asha Roy, 98765 43210\n\n Bala - +91 98765-43211\nChitra\nD'Souza 9876543212"), {
    students: [{ name: "Asha Roy", phone: "919876543210" }, { name: "Bala", phone: "919876543211" }, { name: "Chitra", phone: "" }, { name: "D'Souza", phone: "919876543212" }], problems: [],
  });
  assert.deepEqual(readStudents("Asha 12345\n9876543210").problems, ["Asha's number isn't a 10-digit mobile number", '"9876543210" needs a name of up to 60 letters']);
});

test("messages to parents keep fees apart from worries about the student", () => {
  const school = attend("xx");
  const late = "2027-02-20";
  assert.match(concernMessage(school.students[0], reasons(school, school.students[0], late), late, "Sample"), /help Asha\. We noticed: absent for the last 2 classes\. Could/);
  assert.match(concernMessage(two.students[0], reasons(two, two.students[0], late), late, "Sample"), /₹1,000 is due for Asha's tuition \(1 month\)/);
  const sample = sampleSchool(TODAY);
  assert.match(progressNote(sample, sample.students[0], TODAY, "Sample"), /Aarav's progress[^]*Attendance: \d+ of \d+ classes\nTriangles: 39 out of 50 \(batch average \d+%\)\nTrigonometry/);
});

test("the page opens on the class to mark", () => {
  const morning = { ...batch, id: 2, time: "08:00" };
  const school = { ...two, batches: [batch, morning, { ...batch, id: 3, time: "18:00", days: [2] }] };
  const monday = "2027-01-04";
  assert.equal(classToMark(school, monday, "07:30")?.id, 2);
  assert.equal(classToMark(school, monday, "16:10")?.id, 1);
  const saved = saveAttendance(school, 2, monday, []);
  assert.equal(classToMark(saved, monday, "09:00")?.id, 1);
  assert.equal(classToMark(saveAttendance(saved, 1, monday, []), monday, "17:00")?.id, 2);
  assert.equal(classToMark(school, "2027-01-06", "09:00")?.id, 1);
});

test("a late student counts as present, and the week starts on Monday", () => {
  const saved = saveAttendance(two, 1, TODAY, [1], [2]);
  assert.deepEqual(saved.sessions, [{ batchId: 1, date: TODAY, present: [2], absent: [1], late: [2] }]);
  assert.deepEqual(removeStudent(saved, 2).sessions[0].late, []);
  assert.deepEqual([weekOf(TODAY)[0], weekOf("2027-02-01")[0]], ["2027-01-25", "2027-02-01"]);
});
