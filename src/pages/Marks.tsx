import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Save, Trash2, Pencil, Award } from 'lucide-react';
import { Card, Button, Alert, Spinner, EmptyState, Modal, Field, inputClass } from '@/components/ui';
import { getStudents, getCourses, getMarks, saveMark, deleteMark, getGradingRules, gradeFor } from '@/lib/db';
import type { Student, Course, MarkRecord, GradingRule } from '@/types';

interface FormState {
  student_id: string;
  course_id: string;
  exam_type: 'internal' | 'semester';
  marks_obtained: string;
  max_marks: string;
}

const emptyForm: FormState = {
  student_id: '',
  course_id: '',
  exam_type: 'internal',
  marks_obtained: '',
  max_marks: '50',
};

export default function Marks() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [records, setRecords] = useState<MarkRecord[]>([]);
  const [rules, setRules] = useState<GradingRule[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [filterStudent, setFilterStudent] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MarkRecord | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<MarkRecord | null>(null);

  const load = () => {
    Promise.all([getStudents(), getCourses(), getMarks(), getGradingRules()])
      .then(([sts, crs, recs, rls]) => {
        setStudents(sts);
        setCourses(crs);
        setRecords(recs);
        setRules(rls);
      })
      .catch((e) => setError(e.message || 'Failed to load marks.'));
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(
    () => (filterStudent ? records.filter((r) => r.student_id === filterStudent) : records),
    [records, filterStudent]
  );

  const summary = useMemo(() => {
    if (!filterStudent) return null;
    const recs = records.filter((r) => r.student_id === filterStudent);
    if (recs.length === 0) return null;
    const total = recs.reduce((s, r) => s + r.marks_obtained, 0);
    const max = recs.reduce((s, r) => s + r.max_marks, 0);
    const pct = max ? Math.round((total / max) * 10000) / 100 : 0;
    return { total, max, pct, grade: gradeFor(pct, rules)?.grade ?? '—' };
  }, [records, filterStudent, rules]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, student_id: filterStudent });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (r: MarkRecord) => {
    setEditing(r);
    setForm({
      student_id: r.student_id,
      course_id: r.course_id ?? '',
      exam_type: r.exam_type,
      marks_obtained: String(r.marks_obtained),
      max_marks: String(r.max_marks),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const obtained = Number(form.marks_obtained);
    const max = Number(form.max_marks);
    if (!form.student_id || !form.course_id) {
      setFormError('Please select a student and a course.');
      return;
    }
    if (!form.marks_obtained || Number.isNaN(obtained) || obtained < 0) {
      setFormError('Enter valid marks obtained (0 or more).');
      return;
    }
    if (!form.max_marks || Number.isNaN(max) || max <= 0) {
      setFormError('Max marks must be greater than zero.');
      return;
    }
    if (obtained > max) {
      setFormError('Marks obtained cannot exceed max marks.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await saveMark(
        {
          student_id: form.student_id,
          course_id: form.course_id,
          exam_type: form.exam_type,
          marks_obtained: obtained,
          max_marks: max,
        },
        editing?.id
      );
      setNotice(editing ? 'Marks updated successfully.' : 'Marks saved successfully.');
      setModalOpen(false);
      load();
    } catch (e: any) {
      setFormError(e.message || 'Failed to save marks.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMark(deleting.id);
      setNotice('Mark record deleted.');
      setDeleting(null);
      load();
    } catch (e: any) {
      setError(e.message || 'Failed to delete record.');
    }
  };

  if (!students) return <Spinner label="Loading marks..." />;

  const studentName = (id: string) => students.find((s) => s.id === id)?.full_name ?? '—';
  const courseLabel = (id: string | null) => {
    const c = courses.find((x) => x.id === id);
    return c ? `${c.code} — ${c.title}` : '—';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Marks Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Record internal and semester exam marks with automatic grades.
          </p>
        </div>
        <Button onClick={openAdd} disabled={students.length === 0 || courses.length === 0}>
          <Save className="w-4 h-4" />
          Enter Marks
        </Button>
      </div>

      {error && <Alert kind="error" message={error} />}
      {notice && <Alert kind="success" message={notice} />}

      {students.length === 0 || courses.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ClipboardList className="w-6 h-6" />}
            title="Students and courses needed"
            subtitle="Add students and courses first, then enter marks here."
          />
        </Card>
      ) : (
        <>
          <Card className="p-4">
            <select
              className={inputClass}
              value={filterStudent}
              onChange={(e) => setFilterStudent(e.target.value)}
            >
              <option value="">All students</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.roll_number} — {s.full_name}
                </option>
              ))}
            </select>
          </Card>

          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Total Marks', value: `${summary.total} / ${summary.max}` },
                { label: 'Overall %', value: `${summary.pct}%` },
                { label: 'Grade', value: summary.grade },
                {
                  label: 'Subjects',
                  value: records.filter((r) => r.student_id === filterStudent).length,
                },
              ].map(({ label, value }) => (
                <Card key={label} className="p-4 text-center">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-xl font-bold mt-1 text-gray-900">{value}</p>
                </Card>
              ))}
            </div>
          )}

          <Card className="overflow-hidden">
            {visible.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="w-6 h-6" />}
                title="No marks recorded"
                subtitle={'Click "Enter Marks" to add the first record.'}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[760px]">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr className="text-left text-gray-500">
                      <th className="py-3 px-4 font-medium">Student</th>
                      <th className="py-3 px-4 font-medium">Course</th>
                      <th className="py-3 px-4 font-medium">Exam</th>
                      <th className="py-3 px-4 font-medium">Marks</th>
                      <th className="py-3 px-4 font-medium">%</th>
                      <th className="py-3 px-4 font-medium">Grade</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {visible.map((r) => {
                      const pct = r.percentage ?? 0;
                      const g = gradeFor(pct, rules);
                      return (
                        <tr key={r.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-3 px-4 font-medium text-gray-900">{studentName(r.student_id)}</td>
                          <td className="py-3 px-4 text-gray-700">{courseLabel(r.course_id)}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                r.exam_type === 'internal'
                                  ? 'bg-sky-100 text-sky-700'
                                  : 'bg-violet-100 text-violet-700'
                              }`}
                            >
                              {r.exam_type === 'internal' ? 'Internal' : 'Semester'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-700">
                            {r.marks_obtained} / {r.max_marks}
                          </td>
                          <td className="py-3 px-4 font-medium">{pct}%</td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                                g?.grade === 'F'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-green-100 text-green-700'
                              }`}
                            >
                              <Award className="w-3 h-3" />
                              {g?.grade ?? '—'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEdit(r)}
                                className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50"
                                title="Edit"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeleting(r)}
                                className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Enter/edit marks modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Marks' : 'Enter Marks'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <Field label="Student" required>
            <select
              className={inputClass}
              value={form.student_id}
              onChange={(e) => setForm({ ...form, student_id: e.target.value })}
              disabled={!!editing}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.roll_number} — {s.full_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Course" required>
            <select
              className={inputClass}
              value={form.course_id}
              onChange={(e) => setForm({ ...form, course_id: e.target.value })}
              disabled={!!editing}
            >
              <option value="">Select course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Exam Type" required>
            <select
              className={inputClass}
              value={form.exam_type}
              onChange={(e) =>
                setForm({ ...form, exam_type: e.target.value as 'internal' | 'semester' })
              }
            >
              <option value="internal">Internal</option>
              <option value="semester">Semester</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Marks Obtained" required>
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.marks_obtained}
                onChange={(e) => setForm({ ...form, marks_obtained: e.target.value })}
                placeholder="e.g. 42"
              />
            </Field>
            <Field label="Max Marks" required>
              <input
                type="number"
                min={1}
                className={inputClass}
                value={form.max_marks}
                onChange={(e) => setForm({ ...form, max_marks: e.target.value })}
              />
            </Field>
          </div>
          {formError && <Alert kind="error" message={formError} />}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Marks'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleting} title="Delete Mark Record" onClose={() => setDeleting(null)}>
        <p className="text-sm text-gray-600">
          Delete the {deleting?.exam_type} marks record for{' '}
          <strong>{deleting ? studentName(deleting.student_id) : ''}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
