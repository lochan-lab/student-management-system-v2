import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2 } from 'lucide-react';
import { Card, Button, Alert, Spinner, EmptyState, Modal, Field, inputClass } from '@/components/ui';
import { getDepartments, getCourses, addCourse, updateCourse, deleteCourse } from '@/lib/db';
import type { Course, CourseInput, CourseForm, Department } from '@/types';

const YEARS_OPTIONS = ['2024-2025', '2025-2026', '2026-2027'];

const emptyForm: CourseForm = {
  code: '',
  title: '',
  department_id: '',
  academic_year: '2025-2026',
  credits: 3,
  description: '',
};

export default function Courses() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Course | null>(null);

  const load = () => {
    Promise.all([getCourses(), getDepartments()])
      .then(([crs, deps]) => {
        setCourses(crs);
        setDepartments(deps);
      })
      .catch((e) => setError(e.message || 'Failed to load courses.'));
  };

  useEffect(() => {
    load();
  }, []);

  const deptName = useMemo(() => {
    const m = new Map<string, string>();
    departments.forEach((d) => m.set(d.id, d.name));
    return m;
  }, [departments]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setForm({
      code: c.code,
      title: c.title,
      department_id: c.department_id ?? '',
      academic_year: c.academic_year,
      credits: c.credits,
      description: c.description ?? '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.code.trim()) errs.code = 'Course code is required.';
    if (!form.title.trim()) errs.title = 'Course title is required.';
    if (!form.department_id) errs.department_id = 'Department is required.';
    if (!form.academic_year) errs.academic_year = 'Academic year is required.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    setError(null);
    try {
      const payload: CourseInput = {
        ...form,
        code: form.code.trim().toUpperCase(),
        title: form.title.trim(),
        description: form.description.trim() || null,
      };
      if (editing) {
        await updateCourse(editing.id, payload);
        setNotice(`Course "${payload.code}" updated.`);
      } else {
        await addCourse(payload);
        setNotice(`Course "${payload.code}" added.`);
      }
      setModalOpen(false);
      load();
    } catch (e: any) {
      const msg: string = e.message || 'Failed to save course.';
      if (msg.toLowerCase().includes('duplicate')) {
        setFormErrors({ code: 'A course with this code already exists.' });
      } else {
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteCourse(deleting.id);
      setNotice(`Course "${deleting.code}" deleted.`);
      setDeleting(null);
      load();
    } catch (e: any) {
      setError(e.message || 'Failed to delete course.');
    }
  };

  if (!courses) return <Spinner label="Loading courses..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Course Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {courses.length} course{courses.length !== 1 ? 's' : ''} offered this year
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" />
          Add Course
        </Button>
      </div>

      {error && <Alert kind="error" message={error} />}
      {notice && <Alert kind="success" message={notice} />}

      {courses.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="No courses yet"
            subtitle='Click "Add Course" to create the first course.'
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {courses.map((c) => (
            <Card key={c.id} className="p-5 flex flex-col hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold font-mono">
                    {c.code}
                  </span>
                  <h3 className="mt-2 font-semibold text-gray-900 leading-snug">{c.title}</h3>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(c)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleting(c)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {c.description && (
                <p className="mt-2 text-sm text-gray-500 line-clamp-2">{c.description}</p>
              )}
              <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                <span>{c.department_name ?? deptName.get(c.department_id ?? '') ?? '—'}</span>
                <span>{c.academic_year}</span>
                <span>{c.credits} credits</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add/edit modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Course — ${editing.code}` : 'Add New Course'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Course Code" required error={formErrors.code}>
              <input
                className={inputClass}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. CS301"
              />
            </Field>
            <Field label="Credits" required>
              <input
                type="number"
                min={0}
                max={20}
                className={inputClass}
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
              />
            </Field>
          </div>
          <Field label="Course Title" required error={formErrors.title}>
            <input
              className={inputClass}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Data Structures & Algorithms"
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Department" required error={formErrors.department_id}>
              <select
                className={inputClass}
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Academic Year" required error={formErrors.academic_year}>
              <select
                className={inputClass}
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
              >
                {YEARS_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea
              className={inputClass}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short course description"
            />
          </Field>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Course'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleting} title="Delete Course" onClose={() => setDeleting(null)}>
        <p className="text-sm text-gray-600">
          Are you sure you want to delete <strong>{deleting?.code}</strong> — {deleting?.title}? Marks
          linked to this course will also be removed.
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
