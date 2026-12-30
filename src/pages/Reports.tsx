import { useEffect, useMemo, useState } from 'react';
import { Printer, FileText, CalendarCheck, ClipboardList } from 'lucide-react';
import { Card, Spinner, EmptyState, Alert, inputClass } from '@/components/ui';
import {
  getStudents,
  getCourses,
  getAttendance,
  getMarks,
  getGradingRules,
  gradeFor,
} from '@/lib/db';
import type { Student, Course, AttendanceRecord, MarkRecord, GradingRule } from '@/types';

type ReportKind = 'students' | 'attendance' | 'marks';

const KINDS: { key: ReportKind; label: string; icon: typeof FileText }[] = [
  { key: 'students', label: 'Student List', icon: FileText },
  { key: 'attendance', label: 'Attendance Summary', icon: CalendarCheck },
  { key: 'marks', label: 'Performance Report', icon: ClipboardList },
];

export default function Reports() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [marks, setMarks] = useState<MarkRecord[]>([]);
  const [rules, setRules] = useState<GradingRule[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<ReportKind>('students');
  const [deptFilter, setDeptFilter] = useState('');

  useEffect(() => {
    Promise.all([getStudents(), getCourses(), getAttendance(), getMarks(), getGradingRules()])
      .then(([sts, crs, att, mrk, rls]) => {
        setStudents(sts);
        setCourses(crs);
        setAttendance(att);
        setMarks(mrk);
        setRules(rls);
      })
      .catch((e) => setError(e.message || 'Failed to load report data.'));
  }, []);

  const departments = useMemo(
    () => [...new Set((students ?? []).map((s) => s.department))].sort(),
    [students]
  );

  const filteredStudents = useMemo(
    () =>
      (students ?? []).filter((s) => !deptFilter || s.department === deptFilter),
    [students, deptFilter]
  );

  const attendanceRows = useMemo(() => {
    return filteredStudents.map((s) => {
      const recs = attendance.filter((a) => a.student_id === s.id);
      const present = recs.filter((a) => a.status === 'present').length;
      const pct = recs.length ? Math.round((present / recs.length) * 100) : null;
      return { student: s, total: recs.length, present, absent: recs.length - present, pct };
    });
  }, [filteredStudents, attendance]);

  const marksRows = useMemo(() => {
    return filteredStudents.map((s) => {
      const recs = marks.filter((m) => m.student_id === s.id);
      const total = recs.reduce((sum, r) => sum + r.marks_obtained, 0);
      const max = recs.reduce((sum, r) => sum + r.max_marks, 0);
      const pct = max ? Math.round((total / max) * 10000) / 100 : null;
      const grade = pct === null ? '—' : gradeFor(pct, rules)?.grade ?? '—';
      return { student: s, subjects: recs.length, total, max, pct, grade };
    });
  }, [filteredStudents, marks, rules]);

  if (!students) return <Spinner label="Preparing reports..." />;

  const courseName = (id: string | null) => {
    const c = courses.find((x) => x.id === id);
    return c ? c.code : '—';
  };

  const reportTitle: Record<ReportKind, string> = {
    students: 'Student List Report',
    attendance: 'Attendance Summary Report',
    marks: 'Academic Performance Report',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Generate and print student, attendance and performance reports.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Printer className="w-4 h-4" />
          Print Report
        </button>
      </div>

      {error && <Alert kind="error" message={error} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
        {KINDS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setKind(key)}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
              kind === key
                ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                : 'border-gray-200 bg-white hover:border-blue-300'
            }`}
          >
            <Icon className={`w-5 h-5 ${kind === key ? 'text-blue-600' : 'text-gray-400'}`} />
            <span className={`text-sm font-medium ${kind === key ? 'text-blue-700' : 'text-gray-700'}`}>
              {label}
            </span>
          </button>
        ))}
      </div>

      <Card className="p-5 sm:p-8 print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{reportTitle[kind]}</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              College Student Management System · Generated on{' '}
              {new Date().toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <select
            className={`${inputClass} max-w-48 print:hidden`}
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {filteredStudents.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No data for this report"
            subtitle="Add students or adjust the department filter."
          />
        ) : (
          <div className="overflow-x-auto">
            {kind === 'students' && (
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-4 font-medium">#</th>
                    <th className="py-2 pr-4 font-medium">Roll No.</th>
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium">Department</th>
                    <th className="py-2 pr-4 font-medium">Year</th>
                    <th className="py-2 pr-4 font-medium">Email</th>
                    <th className="py-2 font-medium">Phone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map((s, i) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-4 text-gray-400">{i + 1}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{s.roll_number}</td>
                      <td className="py-2 pr-4 font-medium text-gray-900">{s.full_name}</td>
                      <td className="py-2 pr-4">{s.department}</td>
                      <td className="py-2 pr-4">{s.year_of_study}</td>
                      <td className="py-2 pr-4 text-gray-500 text-xs">{s.email}</td>
                      <td className="py-2 text-gray-500 text-xs">{s.phone || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {kind === 'attendance' && (
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-4 font-medium">#</th>
                    <th className="py-2 pr-4 font-medium">Roll No.</th>
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium text-center">Total</th>
                    <th className="py-2 pr-4 font-medium text-center">Present</th>
                    <th className="py-2 pr-4 font-medium text-center">Absent</th>
                    <th className="py-2 font-medium text-center">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {attendanceRows.map((r, i) => (
                    <tr key={r.student.id}>
                      <td className="py-2 pr-4 text-gray-400">{i + 1}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{r.student.roll_number}</td>
                      <td className="py-2 pr-4 font-medium text-gray-900">{r.student.full_name}</td>
                      <td className="py-2 pr-4 text-center">{r.total}</td>
                      <td className="py-2 pr-4 text-center text-green-700">{r.present}</td>
                      <td className="py-2 pr-4 text-center text-red-700">{r.absent}</td>
                      <td className="py-2 text-center font-medium">
                        {r.pct === null ? '—' : `${r.pct}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {kind === 'marks' && (
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-4 font-medium">#</th>
                    <th className="py-2 pr-4 font-medium">Roll No.</th>
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium text-center">Subjects</th>
                    <th className="py-2 pr-4 font-medium text-center">Total</th>
                    <th className="py-2 pr-4 font-medium text-center">%</th>
                    <th className="py-2 font-medium text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {marksRows.map((r, i) => (
                    <tr key={r.student.id}>
                      <td className="py-2 pr-4 text-gray-400">{i + 1}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{r.student.roll_number}</td>
                      <td className="py-2 pr-4 font-medium text-gray-900">{r.student.full_name}</td>
                      <td className="py-2 pr-4 text-center">{r.subjects}</td>
                      <td className="py-2 pr-4 text-center">
                        {r.total} / {r.max}
                      </td>
                      <td className="py-2 pr-4 text-center font-medium">
                        {r.pct === null ? '—' : `${r.pct}%`}
                      </td>
                      <td className="py-2 text-center font-semibold">{r.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-gray-200 text-xs text-gray-400 flex justify-between">
          <span>Confidential — for internal college use</span>
          <span>Signature: ____________________</span>
        </div>
      </Card>
    </div>
  );
}
