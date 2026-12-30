import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, CalendarCheck, ClipboardList, UserPlus, ArrowRight } from 'lucide-react';
import { Card, StatCard, Spinner, Alert, EmptyState } from '@/components/ui';
import { getStudents, getCourses, getAttendance, getMarks, getGradingRules, gradeFor } from '@/lib/db';
import type { Student, Course, AttendanceRecord, MarkRecord, GradingRule } from '@/types';

interface DashboardData {
  students: Student[];
  courses: Course[];
  attendance: AttendanceRecord[];
  marks: MarkRecord[];
  rules: GradingRule[];
}

function BarChart({ data }: { data: { label: string; value: number; max: number }[] }) {
  return (
    <div className="space-y-3">
      {data.map((d) => (
        <div key={d.label}>
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span className="truncate max-w-[60%]" title={d.label}>{d.label}</span>
            <span className="font-medium">{d.value}%</span>
          </div>
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-700"
              style={{ width: `${Math.min(100, (d.value / d.max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getStudents(), getCourses(), getAttendance(), getMarks(), getGradingRules()])
      .then(([students, courses, attendance, marks, rules]) =>
        setData({ students, courses, attendance, marks, rules })
      )
      .catch((e) => setError(e.message || 'Failed to load dashboard data.'));
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const totalSessions = data.attendance.length;
    const presentSessions = data.attendance.filter((a) => a.status === 'present').length;
    const attendancePct = totalSessions ? Math.round((presentSessions / totalSessions) * 100) : 0;

    const avgMarkPct = data.marks.length
      ? Math.round(
          (data.marks.reduce((sum, m) => sum + (m.percentage ?? 0), 0) / data.marks.length) * 10
        ) / 10
      : 0;

    const recent = [...data.students]
      .sort((a, b) => (b.created_at > a.created_at ? 1 : -1))
      .slice(0, 5);

    const byDept = new Map<string, number>();
    for (const s of data.students) {
      byDept.set(s.department, (byDept.get(s.department) ?? 0) + 1);
    }
    const deptChart = [...byDept.entries()].map(([label, count]) => ({
      label,
      value: count,
      max: Math.max(...byDept.values()),
    }));

    // average mark percentage per course for the performance chart
    const byCourse = new Map<string, { sum: number; n: number }>();
    for (const m of data.marks) {
      const course = data.courses.find((c) => c.id === m.course_id);
      if (!course) continue;
      const cur = byCourse.get(course.code) ?? { sum: 0, n: 0 };
      cur.sum += m.percentage ?? 0;
      cur.n += 1;
      byCourse.set(course.code, cur);
    }
    const perfChart = [...byCourse.entries()].map(([code, { sum, n }]) => ({
      label: code,
      value: Math.round(sum / n),
      max: 100,
    }));

    const gradeCounts = new Map<string, number>();
    for (const m of data.marks) {
      const pct = m.percentage ?? 0;
      const g = gradeFor(pct, data.rules)?.grade ?? '—';
      gradeCounts.set(g, (gradeCounts.get(g) ?? 0) + 1);
    }

    return { attendancePct, avgMarkPct, recent, deptChart, perfChart, gradeCounts };
  }, [data]);

  if (error) {
    return <Alert kind="error" message={error} />;
  }
  if (!stats) {
    return <Spinner label="Loading dashboard..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Overview of students, attendance and academic performance.
          </p>
        </div>
        <Link
          to="/students"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Manage Students
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-6 h-6" />}
          label="Total Students"
          value={data!.students.length}
          accent="bg-blue-600"
        />
        <StatCard
          icon={<BookOpen className="w-6 h-6" />}
          label="Total Courses"
          value={data!.courses.length}
          accent="bg-emerald-600"
        />
        <StatCard
          icon={<CalendarCheck className="w-6 h-6" />}
          label="Attendance"
          value={`${stats.attendancePct}%`}
          accent="bg-amber-500"
        />
        <StatCard
          icon={<ClipboardList className="w-6 h-6" />}
          label="Average Marks"
          value={`${stats.avgMarkPct}%`}
          accent="bg-sky-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Students by Department</h2>
          {stats.deptChart.length === 0 ? (
            <EmptyState icon={<Users className="w-6 h-6" />} title="No students yet" />
          ) : (
            <BarChart data={stats.deptChart} />
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Average Performance by Course</h2>
          {stats.perfChart.length === 0 ? (
            <EmptyState icon={<ClipboardList className="w-6 h-6" />} title="No marks recorded yet" />
          ) : (
            <BarChart data={stats.perfChart} />
          )}
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Recently Added Students</h2>
          <Link
            to="/students"
            className="text-sm text-blue-600 font-medium inline-flex items-center gap-1 hover:gap-2 transition-all"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {stats.recent.length === 0 ? (
          <EmptyState
            icon={<UserPlus className="w-6 h-6" />}
            title="No students yet"
            subtitle="Add your first student from the Students page."
          />
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Roll No.</th>
                  <th className="py-2 pr-4 font-medium">Department</th>
                  <th className="py-2 pr-4 font-medium">Year</th>
                  <th className="py-2 font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stats.recent.map((s) => {
                  const recs = data!.attendance.filter((a) => a.student_id === s.id);
                  const pct = recs.length
                    ? Math.round(
                        (recs.filter((a) => a.status === 'present').length / recs.length) * 100
                      )
                    : null;
                  return (
                    <tr key={s.id} className="text-gray-700">
                      <td className="py-2.5 pr-4 font-medium text-gray-900">{s.full_name}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{s.roll_number}</td>
                      <td className="py-2.5 pr-4">{s.department}</td>
                      <td className="py-2.5 pr-4">Year {s.year_of_study}</td>
                      <td className="py-2.5">
                        {pct === null ? (
                          <span className="text-gray-400">—</span>
                        ) : (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                              pct >= 75
                                ? 'bg-green-100 text-green-700'
                                : pct >= 50
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {pct}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
