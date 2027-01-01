"use client";

import { ArrowLeft, CalendarDays, Check, ChevronRight, ExternalLink, FilePenLine, IndianRupee, MessageCircle, Pencil, Plus, UserPlus, Users } from "lucide-react";
import { Lexend } from "next/font/google";
import { useState, type FormEvent } from "react";
import { formatDate, formatTime, inr, timeInIndia, todayInIndia } from "@/shared/format";
import { createLocalStore, parseAs, useHash } from "@/shared/localStore";
import { AppShell, MainAction } from "@/shared/ui/AppShell";
import { EmptyState, Modal, useToast } from "@/shared/ui/kit";
import { UpiModal } from "@/shared/ui/UpiModal";
import { indianMobile, whatsappLink } from "@/shared/whatsapp";
import { defaultConfig, MAX_FEE, MAX_MARKS, WEEKDAYS } from "./config";
import {
  absentMessage, addStudents, average, classesOf, classToMark, concernMessage, feeDue, feeMessage, inBatch, needsAttention, nextId, pay, progressNote, readStudents, reasons, removeStudent,
  resultsOf, sampleSchool, saveAttendance, weekday, weekOf, type Batch, type School, type Student, type Test,
} from "./logic";
import { ParentPage } from "./Parent";
import { Reasons, Register, Results } from "./parts";
import "./theme.css";

const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", preload: false });

type Config = typeof defaultConfig;

const isDay = (v: unknown) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v);
const store = createLocalStore<School>(
  "my-tuition-batches-demo",
  parseAs<School>({
    batches: [{ id: "number", name: "string", days: ["number"], time: (v) => typeof v === "string" && /^\d\d:\d\d$/.test(v), fee: "number" }],
    students: [{ id: "number", name: "string", phone: "string", batchId: "number", fee: "number", paidUntil: isDay, spokenOn: (v) => v === "" || isDay(v) }],
    sessions: [{ batchId: "number", date: isDay, present: ["number"], absent: ["number"], late: (v) => v === undefined || (Array.isArray(v) && v.every((id) => typeof id === "number")) }],
    tests: [{ id: "number", batchId: "number", name: "string", date: isDay, max: (v) => typeof v === "number" && v > 0, marks: [{ studentId: "number", score: "number" }] }],
    payments: [{ id: "number", studentId: "number", date: isDay, amount: "number" }],
  }),
  () => sampleSchool(todayInIndia()),
);

const goTo = (hash: string) => { window.location.hash = hash; };

type Toast = (text: string, undo?: () => void) => void;
type Common = { school: School; config: Config; today: string; collect: (id: number) => void; showToast: Toast };

const TABS = [
  { hash: "", label: "Timetable", icon: CalendarDays },
  { hash: "#parents", label: "Parents", icon: MessageCircle, phoneOnly: true },
  { hash: "#students", label: "Students", icon: Users },
  { hash: "#tests", label: "Tests", icon: FilePenLine },
];

export default function MyTuitionBatches({ config = defaultConfig }: { config?: Config }) {
  const school = store.use();
  const [view, id, day] = useHash().slice(1).split("/");
  const [toast, showToast] = useToast();
  const [payingId, setPayingId] = useState<number | null>(null);
  const today = todayInIndia();

  if (!school) return <p className="p-8">Opening the register…</p>;

  const student = school.students.find((s) => String(s.id) === id);
  const paying = school.students.find((s) => s.id === payingId);
  const common: Common = { school, config, today, collect: setPayingId, showToast };
  const forParent = view === "parent" && student;
  const shown = student ?? school.students[0];
  const tab = view === "students" || view === "student" ? "#students" : view === "tests" || view === "test" ? "#tests" : view === "parents" ? "#parents" : "";
  const test = view === "test" && school.tests.find((t) => String(t.id) === id);

  return (
    <AppShell
      name="MyTuitionBatches"
      brand={config}
      trade="my-tuition-batches"
      fonts={lexend.variable}
      tabs={forParent ? [] : TABS}
      at={tab}
      other={forParent ? { label: "Teacher", hash: `#student/${student.id}` } : shown && { label: "Parent", hash: `#parent/${shown.id}` }}
      onSample={() => {
        store.reset();
        goTo("");
        showToast("Sample data loaded");
      }}
    >
      {forParent ? <ParentPage school={school} student={student} centre={config.companyName} today={today} pay={() => setPayingId(student.id)} />
        : view === "student" && student ? <StudentPage key={student.id} student={student} {...common} />
        : tab === "#students" ? <Students {...common} />
        : test ? <MarksPage key={test.id} test={test} {...common} />
        : tab === "#tests" ? <Tests {...common} />
        : <Today shown={tab === "#parents" ? "parents" : view === "class" ? "class" : "board"} batchId={Number(id)} date={view === "class" && isDay(day) && day <= today ? day : today} {...common} />}
      {paying && (
        <UpiModal
          name={paying.name} phone={paying.phone} purpose="tuition fee" amount={feeDue(paying, today).amount} payee={config.companyName} upiId={config.upiId}
          close={() => setPayingId(null)}
          paid={() => { store.set(pay(school, paying.id, today)); setPayingId(null); showToast(`${inr(feeDue(paying, today).amount)} from ${paying.name} marked as paid`, () => { store.set(school); }); }}
        />
      )}
      {toast}
    </AppShell>
  );
}

const meets = (batch: Batch) => `${batch.days.map((d) => WEEKDAYS[d]).join(", ")} at ${formatTime(batch.time)}`;

function WhatsApp({ text, phone, label, about, showToast, className = "" }: { text: string; phone: string; label: string; about?: string; showToast: Toast; className?: string }) {
  return <a className={`btn btn-whatsapp ${className}`} target="_blank" rel="noreferrer" aria-label={about && `${label} ${about}`} href={whatsappLink(text, indianMobile(phone))} onClick={() => showToast("WhatsApp message ready")}><MessageCircle aria-hidden className="size-4" />{label}</a>;
}

/** The week on a chalkboard, the chosen class in a notebook, and the parents to call. A phone shows one at a time. */
function Today({ school, config, today, collect, showToast, shown, batchId, date }: Common & { shown: "board" | "class" | "parents"; batchId: number; date: string }) {
  const now = timeInIndia();
  const [day, setDay] = useState(date);
  const classes = school.batches.filter((b) => b.days.includes(weekday(day))).toSorted((a, b) => a.time.localeCompare(b.time));
  const batch = school.batches.find((b) => b.id === batchId) ?? classToMark(school, date, now);
  const list = needsAttention(school, today);

  return (
    <div className="grid grid-cols-1 items-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(20rem,25rem)_minmax(0,1fr)]">
      <section aria-labelledby="board" className={`board p-4 max-lg:-mx-4 max-lg:-my-4 max-lg:min-h-[calc(100dvh-7.5rem)] lg:rounded-2xl lg:border-8 lg:border-[#9c7a50] lg:p-5 ${shown === "board" ? "" : "max-lg:hidden"}`}>
        <h1 id="board" className="text-center text-2xl leading-tight">{config.companyName}</h1>
        <p className="text-center text-white/85">This week&apos;s classes</p>
        <div role="group" aria-label="Day" className="mt-4 grid grid-cols-7 gap-1.5">
          {weekOf(day).map((d) => <button key={d} type="button" aria-pressed={d === day} aria-label={`${WEEKDAYS[weekday(d)]}, ${formatDate(d)}`} onClick={() => setDay(d)} className="chalk min-h-13 min-w-0 text-sm leading-tight hover:bg-white/10 aria-pressed:bg-[#f4f6ee] aria-pressed:text-ink">{WEEKDAYS[weekday(d)]}<strong className="block text-base font-semibold">{Number(d.slice(8))}</strong></button>)}
        </div>
        {classes.length === 0 && <p className="mt-6 text-center text-white/85">No classes on this day.</p>}
        <ul className="mt-5 grid gap-4">
          {classes.map((b) => {
            const session = school.sessions.find((s) => s.batchId === b.id && s.date === day);
            const count = inBatch(school, b.id).length;
            const text = <><span className="min-w-0 flex-1"><strong className="block text-lg leading-snug font-semibold break-words">{b.name}</strong><span className="text-white/85">{count} {count === 1 ? "student" : "students"}</span><span className={`block font-semibold ${session ? "text-[#bdf0cf]" : "text-[#ffd98a]"}`}>{session ? `${session.present.length} came, ${session.absent.length} absent` : day > today ? "Coming up" : day < today || b.time <= now ? "Attendance not marked" : "Later today"}</span></span></>;
            return (
              <li key={b.id}>
                <p className="mb-1 font-semibold">{formatTime(b.time)}</p>
                {day > today ? <div className="chalk flex p-3.5">{text}</div> : <a href={`#class/${b.id}/${day}`} aria-current={shown === "class" && b.id === batchId && day === date ? "true" : undefined} className="chalk flex items-center gap-2 p-3.5 hover:bg-white/10 lg:aria-current:bg-white/15">{text}<ChevronRight aria-hidden className="size-6 shrink-0" /></a>}
              </li>
            );
          })}
        </ul>
        <label className="mt-6 flex flex-wrap items-center justify-between gap-2 text-white/85">Another week<input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="chalk min-h-11 bg-transparent px-3 text-white scheme-dark" /></label>
        <a href="#students" className="chalk mt-4 flex min-h-12 items-center justify-center font-semibold hover:bg-white/10">All students</a>
      </section>

      <div className={`min-w-0 ${shown === "board" ? "max-lg:hidden" : ""}`}>
        <section aria-labelledby="attendance" className={shown === "parents" ? "max-lg:hidden" : ""}>
          <a href="#" className="btn -mt-2 -ml-2 px-3 text-quiet hover:bg-ink/10 lg:hidden"><ArrowLeft aria-hidden className="size-4" />Timetable</a>
          {batch ? (
            <>
              <h2 id="attendance" className="title text-center text-2xl leading-tight lg:text-left lg:text-3xl">{batch.name}</h2>
              <p className="text-center text-quiet lg:text-left">Attendance for {formatDate(date)}</p>
              <Roll key={`${batch.id}-${date}`} batch={batch} date={date} school={school} centre={config.companyName} showToast={showToast} />
            </>
          ) : <EmptyState text="There are no batches yet." action="Add students" onAction={() => goTo("students")} />}
        </section>

        <section aria-labelledby="attention" className={`lg:mt-10 ${shown === "parents" ? "" : "max-lg:hidden"}`}>
        <h2 id="attention" className="title text-2xl leading-tight">Parents to speak to</h2>
        <p className="mt-1 text-quiet">{list.length ? `${list.length} ${list.length === 1 ? "student needs" : "students need"} attention, the most urgent first.` : "No student shows a warning sign."}</p>
        <ul className="mt-3 grid gap-3 xl:grid-cols-2">
          {list.map(({ student, reasons }) => (
            <li key={student.id} className="drawn p-4">
              <a href={`#student/${student.id}`} className="-my-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3 hover:underline"><strong className="text-lg font-semibold break-words">{student.name}</strong><span className="text-sm text-quiet">{school.batches.find((b) => b.id === student.batchId)?.name}</span></a>
              <Reasons list={reasons} />
              <div className="mt-3 flex flex-wrap gap-2">
                <WhatsApp className="px-3" label="Message parent" about={`of ${student.name}`} phone={student.phone} text={concernMessage(student, reasons, today, config.companyName)} showToast={showToast} />
                {reasons.every((r) => r.kind === "Fee") ? <button type="button" className="btn btn-outline px-3" onClick={() => collect(student.id)}><IndianRupee aria-hidden className="size-4" />Collect</button>
                  : <button type="button" className="btn btn-outline px-3" onClick={() => { update(school, { ...student, spokenOn: today }); showToast(`${student.name} is off this list for 7 days`, () => { store.set(school); }); }}>Spoken to</button>}
              </div>
            </li>
          ))}
        </ul>
        </section>
      </div>
    </div>
  );
}

const update = (school: School, student: Student) => store.set({ ...school, students: school.students.map((s) => (s.id === student.id ? student : s)) });

/** Everyone is present until their name is tapped. */
function Roll({ batch, date, school, centre, showToast }: { batch: Batch; date: string; school: School; centre: string; showToast: Toast }) {
  const saved = school.sessions.find((s) => s.batchId === batch.id && s.date === date);
  const students = inBatch(school, batch.id);
  const [absent, setAbsent] = useState<number[]>(saved?.absent ?? []);
  const [late, setLate] = useState<number[]>(saved?.late ?? []);
  const [editing, setEditing] = useState(!saved);
  const away = students.filter((s) => absent.includes(s.id));
  const slow = students.filter((s) => late.includes(s.id)).length;
  const summary = (
    <dl className="drawn mt-4 grid grid-cols-4 py-2.5 text-center">
      {[["Present", students.length - away.length], ["Absent", away.length], ["Late", slow], ["Total", students.length]].map(([name, value]) => <div key={name} className="flex flex-col-reverse"><dt className="text-sm text-quiet">{name}</dt><dd className="text-xl leading-tight font-semibold">{value}</dd></div>)}
    </dl>
  );
  const mark = (id: number, as: string) => {
    setAbsent(as === "Absent" ? [...absent.filter((x) => x !== id), id] : absent.filter((x) => x !== id));
    setLate(as === "Late" ? [...late.filter((x) => x !== id), id] : late.filter((x) => x !== id));
  };

  if (!students.length) return <div className="mt-5"><EmptyState text="This batch has no students yet." action="Add students" onAction={() => { goTo("students"); }} /></div>;
  if (!editing)
    return (
      <div role="status">
        {summary}
        <p className="mt-3 flex items-center gap-2 font-semibold text-good"><Check aria-hidden className="size-5" />Attendance is saved</p>
        {away.length > 0 && (
          <ul className="mt-3 divide-y divide-line border-y border-line bg-surface">
            {away.map((s) => <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"><strong className="min-w-0 font-semibold break-words">{s.name}</strong><WhatsApp className="px-3" label="Tell parent" about={`of ${s.name}`} phone={s.phone} text={absentMessage(s, batch.name, date, centre)} showToast={showToast} /></li>)}
          </ul>
        )}
        <button type="button" className="btn btn-outline mt-4" onClick={() => setEditing(true)}><Pencil aria-hidden className="size-4" />Change attendance</button>
      </div>
    );

  return (
    <div>
      {summary}
      <p className="mt-3 text-quiet">Everyone starts as present. Change only those who are absent (A) or late (L).</p>
      <ol className="mt-2 border-t border-[#bcd3df] bg-surface/80 xl:columns-2 xl:gap-10">
        {students.map((s, i) => {
          const now = absent.includes(s.id) ? "Absent" : late.includes(s.id) ? "Late" : "Present";
          return (
            <li key={s.id} className="flex min-h-15 break-inside-avoid items-center gap-2 border-b border-[#bcd3df]">
              <span aria-hidden className="w-7 shrink-0 text-right text-quiet">{i + 1}</span><strong className="min-w-0 flex-1 px-1 text-lg leading-tight font-medium break-words">{s.name}</strong>
              <span role="group" aria-label={s.name} className="flex shrink-0 gap-1.5">
                {(["Present", "Absent", "Late"] as const).map((as) => <button key={as} type="button" aria-label={as} aria-pressed={now === as} onClick={() => mark(s.id, as)} className={`size-11 rounded-(--control-radius) border border-edge bg-surface font-semibold aria-pressed:border-transparent aria-pressed:text-white ${{ Present: "aria-pressed:bg-good", Absent: "aria-pressed:bg-late", Late: "aria-pressed:bg-warn" }[as]}`}>{as[0]}</button>)}
              </span>
            </li>
          );
        })}
      </ol>
      <MainAction>
        <button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => { store.set(saveAttendance(school, batch.id, date, absent, late)); setEditing(false); showToast("Attendance saved", () => { store.set(school); setEditing(true); }); }}>
          Save attendance
        </button>
      </MainAction>
    </div>
  );
}

function Students({ school, config, today, collect, showToast }: Common) {
  const [only, setOnly] = useState("all");
  const [adding, setAdding] = useState(false);
  const owed = (s: Student) => feeDue(s, today).amount;
  const total = school.students.reduce((sum, s) => sum + owed(s), 0);
  const shown = school.students
    .filter((s) => only === "all" || (only === "due" ? owed(s) > 0 : s.batchId === Number(only)))
    .toSorted((a, b) => owed(b) - owed(a) || a.name.localeCompare(b.name));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl leading-tight lg:text-3xl">Students</h1><p className="mt-1 text-quiet">{school.students.length} students, {total ? `${inr(total)} in fees due` : "all fees paid"}</p></div>
        <MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setAdding(true)}><UserPlus aria-hidden className="size-5" />Add students</button></MainAction>
      </div>
      <label className="label mt-4 max-w-xs">Show<select className="field" value={only} onChange={(e) => setOnly(e.target.value)}><option value="all">All students</option><option value="due">Fee due</option>{school.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      {shown.length === 0 ? <div className="mt-4"><EmptyState text="No students here." /></div> : (
        <ul className="card mt-4 divide-y divide-line">
          {shown.map((s) => {
            const due = feeDue(s, today);
            return (
              <li key={s.id} className="grid gap-x-6 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_14rem_17rem] md:items-center">
                <a href={`#student/${s.id}`} className="min-w-0 hover:underline"><strong className="block text-lg font-semibold break-words">{s.name}</strong><span className="text-sm text-quiet">{school.batches.find((b) => b.id === s.batchId)?.name}</span></a>
                <p>{due.amount ? <><strong className="font-semibold text-late">{inr(due.amount)} due</strong><span className="text-sm text-quiet"> since {formatDate(s.paidUntil)}</span></> : <span className="text-quiet">Paid until {formatDate(s.paidUntil)}</span>}</p>
                <div className="flex gap-2 md:justify-end">
                  {due.amount > 0 && <><WhatsApp className="px-3" label="Remind" about={`${s.name}'s parent`} phone={s.phone} text={feeMessage(s, today, config.companyName)} showToast={showToast} /><button type="button" className="btn btn-outline px-3" onClick={() => collect(s.id)}><IndianRupee aria-hidden className="size-4" />Collect</button></>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {adding && <AddStudents school={school} today={today} close={() => setAdding(false)} showToast={showToast} />}
    </>
  );
}

function AddStudents({ school, today, close, showToast }: { school: School; today: string; close: () => void; showToast: Toast }) {
  const [text, setText] = useState("");
  const [batchId, setBatchId] = useState(String(school.batches[0]?.id ?? "new"));
  const [days, setDays] = useState([1, 3, 5]);
  const { students, problems } = readStudents(text);

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const isNew = batchId === "new";
    const batch = isNew ? { id: nextId(school.batches), name: String(form.get("batch")).trim(), days, time: String(form.get("time")), fee: Number(form.get("fee")) } : school.batches.find((b) => String(b.id) === batchId)!;
    store.set(addStudents(isNew ? { ...school, batches: [...school.batches, batch] } : school, batch, students, today));
    showToast(`${students.length} ${students.length === 1 ? "student" : "students"} added to ${batch.name}`, () => { store.set(school); });
    close();
  }

  return (
    <Modal title="Add students" onClose={close}>
      <form onSubmit={add} className="grid gap-4">
        <label className="label">Batch<select className="field" value={batchId} onChange={(e) => setBatchId(e.target.value)}>{school.batches.map((b) => <option key={b.id} value={b.id}>{b.name}, {inr(b.fee)} a month</option>)}<option value="new">Start a new batch</option></select></label>
        {batchId === "new" && (
          <>
            <label className="label">Batch name<input className="field" name="batch" required maxLength={40} placeholder="Class 9 Science" pattern=".*\S.*" title="Please fill this in" /></label>
            <fieldset><legend className="label">Class days</legend><div className="mt-1 grid grid-cols-4 gap-2">{WEEKDAYS.map((name, d) => <button key={name} type="button" aria-pressed={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].toSorted((a, b) => a - b))} className="btn border-edge px-1 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand">{name}</button>)}</div></fieldset>
            <div className="grid grid-cols-2 gap-3"><label className="label">Time<input className="field" name="time" type="time" defaultValue="17:00" required /></label><label className="label">Monthly fee (₹)<input className="field" name="fee" type="number" inputMode="numeric" min="1" max={MAX_FEE} required /></label></div>
          </>
        )}
        <label className="label">Students, one on each line (use made-up names)
          <textarea className="field py-2" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Riya, 98765 43210\nSahil"} aria-describedby="found" required />
        </label>
        <div id="found" aria-live="polite" className="-mt-2 text-sm">{problems.length ? <ul className="font-medium text-late">{problems.slice(0, 3).map((p) => <li key={p} className="break-words">{p}</li>)}</ul> : <p className="text-quiet">{students.length ? `${students.length} ready to add` : "Paste a list. The parent's number can follow the name."}</p>}</div>
        <button className="btn btn-primary min-h-12" disabled={!students.length || problems.length > 0 || (batchId === "new" && !days.length)}>Add {students.length || ""} {students.length === 1 ? "student" : "students"}</button>
      </form>
    </Modal>
  );
}

function StudentPage({ school, student, config, today, collect, showToast }: Common & { student: Student }) {
  const [asking, setAsking] = useState<"edit" | "remove" | null>(null);
  const batch = school.batches.find((b) => b.id === student.batchId);
  const found = reasons(school, student, today);
  const due = feeDue(student, today);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update(school, { ...student, name: String(form.get("name")).trim(), phone: indianMobile(String(form.get("phone"))), batchId: Number(form.get("batch")), fee: Number(form.get("fee")) });
    setAsking(null);
    showToast("Changes saved", () => { store.set(school); });
  }

  return (
    <div className="mx-auto max-w-5xl">
      <a href="#students" className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />All students</a>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl leading-tight lg:text-3xl break-words">{student.name}</h1>{batch && <p className="mt-1 text-quiet">{batch.name}, {meets(batch)}</p>}</div>
        <button type="button" className="btn btn-outline" onClick={() => setAsking("edit")}><Pencil aria-hidden className="size-4" />Edit</button>
      </div>
      {found.length > 0 && (
        <section aria-label="Needs attention" className="card mt-4 border-l-4 border-l-accent p-4">
          <h2 className="font-semibold">Needs attention</h2><Reasons list={found} />
          <WhatsApp className="mt-3" label="Message parent" phone={student.phone} text={concernMessage(student, found, today, config.companyName)} showToast={showToast} />
        </section>
      )}
      <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
        <section aria-labelledby="classes" className="card p-4"><h2 id="classes" className="font-semibold">Latest classes</h2><Register classes={classesOf(school, student.id).slice(-12)} /></section>
        <section aria-labelledby="marks" className="card p-4 md:row-span-3"><h2 id="marks" className="font-semibold">Test marks</h2><Results results={resultsOf(school, student.id).slice(-6)} /></section>
        <section aria-labelledby="fee" className="card p-4">
          <h2 id="fee" className="font-semibold">Fee, {inr(student.fee)} a month</h2>
          <p className="mt-1">{due.amount ? <strong className="font-semibold text-late">{inr(due.amount)} due for {due.months} {due.months === 1 ? "month" : "months"}</strong> : `Paid until ${formatDate(student.paidUntil)}`}</p>
          {due.amount > 0 && <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => collect(student.id)}><IndianRupee aria-hidden className="size-4" />Collect {inr(due.amount)}</button>}
        </section>
        <section aria-labelledby="note" className="card p-4">
          <h2 id="note" className="font-semibold">For the parent</h2>
          <div className="mt-3 grid gap-2">
            <WhatsApp label="Send progress note" phone={student.phone} text={progressNote(school, student, today, config.companyName)} showToast={showToast} />
            <a href={`#parent/${student.id}`} className="btn btn-outline"><ExternalLink aria-hidden className="size-4" />See the parent&apos;s page</a>
          </div>
        </section>
      </div>
      {asking === "edit" && (
        <Modal title="Edit student" onClose={() => setAsking(null)}>
          <form onSubmit={save} className="grid gap-4">
            <label className="label">Name<input className="field" name="name" defaultValue={student.name} required maxLength={60} pattern=".*\S.*" title="Please fill this in" /></label>
            <label className="label">Parent&apos;s WhatsApp number (use a made-up one)<input className="field" name="phone" type="tel" inputMode="tel" maxLength={16} defaultValue={student.phone} onChange={(e) => e.target.setCustomValidity(e.target.value.trim() && !indianMobile(e.target.value) ? "Enter a 10-digit mobile number, or leave this empty." : "")} /></label>
            <label className="label">Batch<select className="field" name="batch" defaultValue={student.batchId}>{school.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
            <label className="label">Monthly fee (₹)<input className="field" name="fee" type="number" inputMode="numeric" min="1" max={MAX_FEE} defaultValue={student.fee} required /></label>
            <button className="btn btn-primary min-h-12">Save changes</button>
            <button type="button" className="btn text-late hover:bg-late/10" onClick={() => setAsking("remove")}>Remove this student</button>
          </form>
        </Modal>
      )}
      {asking === "remove" && (
        <Modal title={`Remove ${student.name}?`} onClose={() => setAsking(null)}>
          <p>This deletes the attendance, marks and payments too.</p>
          <button type="button" className="btn mt-4 w-full bg-late text-white" onClick={() => { store.set(removeStudent(school, student.id)); goTo("students"); showToast(`${student.name} removed`, () => { store.set(school); }); }}>Remove student</button>
          <button type="button" className="btn btn-outline mt-2 w-full" onClick={() => setAsking(null)}>Keep student</button>
        </Modal>
      )}
    </div>
  );
}

function Tests({ school, today }: Common) {
  const [adding, setAdding] = useState(false);
  const tests = school.tests.toSorted((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const test: Test = { id: nextId(school.tests), batchId: Number(form.get("batch")), name: String(form.get("name")).trim(), date: String(form.get("date")), max: Number(form.get("max")), marks: [] };
    store.set({ ...school, tests: [...school.tests, test] });
    goTo(`test/${test.id}`);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl leading-tight lg:text-3xl">Tests</h1><MainAction><button type="button" className="btn btn-primary min-h-12 w-full text-base" onClick={() => setAdding(true)}><Plus aria-hidden className="size-5" />New test</button></MainAction></div>
      {tests.length === 0 ? <div className="mt-4"><EmptyState text="No tests yet." /></div> : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {tests.map((test) => (
            <li key={test.id}>
              <a href={`#test/${test.id}`} className="card flex h-full items-center justify-between gap-4 p-4 hover:border-ink">
                <span className="min-w-0"><strong className="block text-lg font-semibold break-words">{test.name}</strong><span className="text-sm text-quiet">{school.batches.find((b) => b.id === test.batchId)?.name}, {formatDate(test.date)}</span></span>
                <span className="shrink-0 text-right">{test.marks.length ? <><strong className="display block text-2xl leading-tight">{average(test)}%</strong><span className="text-sm text-quiet">average</span></> : <span className="font-semibold text-brand">Enter marks</span>}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {adding && (
        <Modal title="New test" onClose={() => setAdding(false)}>
          <form onSubmit={add} className="grid gap-4">
            <label className="label">Batch<select className="field" name="batch">{school.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
            <label className="label">Test name<input className="field" name="name" required maxLength={60} placeholder="Chapter 4" pattern=".*\S.*" title="Please fill this in" /></label>
            <div className="grid grid-cols-2 gap-3"><label className="label">Date<input className="field" name="date" type="date" max={today} defaultValue={today} required /></label><label className="label">Total marks<input className="field" name="max" type="number" inputMode="numeric" min="1" max={MAX_MARKS} defaultValue="50" required /></label></div>
            <button className="btn btn-primary min-h-12">Next: enter marks</button>
          </form>
        </Modal>
      )}
    </>
  );
}

function MarksPage({ test, school, showToast }: Common & { test: Test }) {
  const batch = school.batches.find((b) => b.id === test.batchId);
  const sat = test.marks.map((m) => m.studentId);
  const students = school.students.filter((s) => s.batchId === test.batchId || sat.includes(s.id)).toSorted((a, b) => a.name.localeCompare(b.name));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const marks = students.flatMap((s) => { const score = String(form.get(`s${s.id}`)).trim(); return score === "" ? [] : [{ studentId: s.id, score: Number(score) }]; });
    store.set({ ...school, tests: school.tests.map((t) => (t.id === test.id ? { ...t, marks } : t)) });
    goTo("tests");
    showToast(`Marks saved for ${marks.length} ${marks.length === 1 ? "student" : "students"}`, () => { store.set(school); });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <a href="#tests" className="btn -mt-2 -ml-3 px-3 text-quiet hover:bg-ink/10"><ArrowLeft aria-hidden className="size-4" />All tests</a>
      <h1 className="text-2xl leading-tight lg:text-3xl break-words">{test.name}</h1>
      <p className="mt-1 text-quiet">{batch?.name}, {formatDate(test.date)}. Marks out of {test.max}. Leave it empty if the student didn&apos;t sit the test.</p>
      {students.length === 0 ? <div className="mt-4"><EmptyState text="This batch has no students yet." /></div> : (
        <form onSubmit={save} className="mt-4">
          <ul className="card grid sm:grid-cols-2 sm:gap-x-8">
            {students.map((s) => (
              <li key={s.id} className="border-b border-line px-4 py-2"><label className="flex items-center justify-between gap-4"><span className="min-w-0 font-semibold break-words">{s.name}</span><input className="field mt-0! w-24! shrink-0 text-right" name={`s${s.id}`} type="number" inputMode="decimal" min="0" max={test.max} step="0.5" defaultValue={test.marks.find((m) => m.studentId === s.id)?.score} /></label></li>
            ))}
          </ul>
          <MainAction><button className="btn btn-primary min-h-12 w-full text-base">Save marks</button></MainAction>
        </form>
      )}
    </div>
  );
}
