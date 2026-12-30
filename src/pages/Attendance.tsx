import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Save, Trash2, History } from 'lucide-react';
import { Card, Button, Alert, Spinner, EmptyState, Field, inputClass } from '@/components/ui';
import {
  getStudents,
  getCourses,
  getAttendance,
  markAttendance,
  deleteAttendance,
} from '@/lib/db';
import type { Student, Course, AttendanceRecord } from '@/types';

export default function Attendance() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<'present' | 'absent'>('present');
  const [saving, setSaving] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(10);

  const load = () => {
    Promise.all([getStudents(), getCourses(), getAttendance()])
      .then(([sts, crs, recs]) => {
        setStudents(sts);
        setCourses(crs);
        setRecords(recs);
      })
      .catch((e) => setError(e.message || 'Failed to load attendance data.'));
  };

  useEffect(() => {
    load();
  }, []);

  const selectedStudent = students?.find((s) => s.id === studentId);
  const selectedCourse = courses.find((c) => c.id === courseId);

  const studentRecords = useMemo(
    () => records.filter((r) => r.student_id === studentId),
    [records, studentId]
  );

  const summary = useMemo(() => {
    const total = studentRecords.length;
    const present = studentRecords.filter((r) => r.status === 'present').length;
    return {
      total,
      present,
      absent: total - present,
      pct: total ? Math.round((present / total) * 100) : null,
    };
  }, [studentRecords]);

  const alreadyMarked = useMemo(
    () =>
      records.some(
        (r) =>
          r.student_id === studentId &&
          r.attendance_date === date &&
          (courseId ? r.subject === selectedCourse?.title : true)
      ),
    [records, studentId, date, courseId, selectedCourse]
  );

  const handleMark = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!studentId) {
      setError('Please select a student.');
      return;
    }
    if (!courseId) {
      setError('Please select a subject.');
      return;
    }
    setSaving(true);
    try {
      await markAttendance([
        {
          student_id: studentId,
          course_id: courseId,
          subject: selectedCourse!.title,
          attendance_date: date,
          status,
        },
      ]);
      setNotice(
        `Attendance marked as ${status.toUpperCase()} for ${selectedStudent?.full_name} in ${selectedCourse!.title} on ${date}.`
      );
      setStatus('present');
      load();
    } catch (e: any) {
      setError(e.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteAttendance(id);
      setNotice('Attendance record deleted.');
      load();
    } catch (e: any) {
      setError(e.message || 'Failed to delete record.');
    }
  };

  if (!students) return <Spinner label="Loading attendance..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Attendance Management</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Mark daily attendance and track each student's history.
        </p>
      </div>

      {error && <Alert kind="error" message={error} />}
      {notice && <Alert kind="success" message={notice} />}

      {students.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarCheck className="w-6 h-6" />}
            title="No students enrolled"
            subtitle="Add students first to be able to mark attendance."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Mark attendance form */}
          <Card className="p-5 lg:col-span-2">
            <h2 className="font-semibold text-gray-900 mb-4">Mark Attendance</h2>
            <form onSubmit={handleMark} className="space-y-4">
              <Field label="Student" required>
                <select
                  className={inputClass}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                >
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.roll_number} — {s.full_name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Subject / Course" required>
                <select
                  className={inputClass}
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                >
                  <option value="">Select subject</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Date" required>
                <input
                  type="date"
                  className={inputClass}
                  value={date}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                />
              </Field>
              <div>
                <span className="block text-sm font-medium text-gray-700 mb-1">Status</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['present', 'absent'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatus(opt)}
                      className={`py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                        status === opt
                          ? opt === 'present'
                            ? 'bg-green-600 border-green-600 text-white'
                            : 'bg-red-600 border-red-600 text-white'
                          : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {opt.charAt(0).toUpperCase() + opt.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              {alreadyMarked && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  A record for this student, subject and date already exists — saving will update it.
                </p>
              )}
              <Button type="submit" disabled={saving} className="w-full">
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Attendance'}
              </Button>
            </form>
          </Card>

          {/* History & stats */}
          <div className="lg:col-span-3 space-y-5">
            {!studentId ? (
              <Card>
                <EmptyState
                  icon={<History className="w-6 h-6" />}
                  title="Select a student"
                  subtitle="Choose a student on the left to view their attendance history and percentage."
                />
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Days', value: summary.total, color: 'text-gray-900' },
                    { label: 'Present', value: summary.present, color: 'text-green-600' },
                    { label: 'Absent', value: summary.absent, color: 'text-red-600' },
                    {
                      label: 'Percentage',
                      value: summary.pct === null ? '—' : `${summary.pct}%`,
                      color:
                        summary.pct === null
                          ? 'text-gray-400'
                          : summary.pct >= 75
                            ? 'text-green-600'
                            : summary.pct >= 50
                              ? 'text-amber-600'
                              : 'text-red-600',
                    },
                  ].map(({ label, value, color }) => (
                    <Card key={label} className="p-4 text-center">
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className={`text-xl font-bold mt-1 ${color}`}>{value}</p>
                    </Card>
                  ))}
                </div>

                <Card className="overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                    <h2 className="font-semibold text-gray-900">
                      History — {selectedStudent?.full_name}
                    </h2>
                    <CalendarCheck className="w-5 h-5 text-blue-600" />
                  </div>
                  {studentRecords.length === 0 ? (
                    <EmptyState
                      icon={<CalendarCheck className="w-6 h-6" />}
                      title="No attendance records"
                      subtitle="Mark attendance for this student to see history."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm min-w-[520px]">
                        <thead className="bg-gray-50 border-b border-gray-100">
                          <tr className="text-left text-gray-500">
                            <th className="py-3 px-5 font-medium">Date</th>
                            <th className="py-3 px-5 font-medium">Subject</th>
                            <th className="py-3 px-5 font-medium">Status</th>
                            <th className="py-3 px-5 font-medium text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {studentRecords.slice(0, historyLimit).map((r) => (
                            <tr key={r.id}>
                              <td className="py-2.5 px-5 text-gray-700">
                                {new Date(r.attendance_date + 'T00:00:00').toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="py-2.5 px-5 text-gray-700">{r.subject}</td>
                              <td className="py-2.5 px-5">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                    r.status === 'present'
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                                </span>
                              </td>
                              <td className="py-2.5 px-5 text-right">
                                <button
                                  onClick={() => handleDelete(r.id)}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                                  title="Delete record"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {studentRecords.length > historyLimit && (
                        <div className="px-5 py-3 border-t border-gray-100 text-center">
                          <button
                            onClick={() => setHistoryLimit((n) => n + 20)}
                            className="text-sm text-blue-600 font-medium hover:underline"
                          >
                            Show more ({studentRecords.length - historyLimit} remaining)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
