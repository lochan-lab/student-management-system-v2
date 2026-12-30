import { useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  Users,
  Eye,
} from 'lucide-react';
import { Card, Button, Alert, Spinner, EmptyState, Modal, Field, inputClass } from '@/components/ui';
import {
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  getDepartments,
  getAttendance,
  getMarks,
  gradeFor,
  isDemoMode,
} from '@/lib/db';
import type { Student, StudentInput, StudentForm } from '@/types';

const YEARS = [1, 2, 3, 4, 5];
const GENDERS = ['Male', 'Female', 'Other'];

const emptyForm: StudentForm = {
  full_name: '',
  roll_number: '',
  email: '',
  phone: '',
  department: '',
  year_of_study: 1,
  date_of_birth: '',
  gender: '',
  address: '',
};

function validate(form: StudentForm): Partial<Record<keyof StudentForm, string>> {
  const errors: Partial<Record<keyof StudentForm, string>> = {};
  if (!form.full_name.trim()) errors.full_name = 'Student name is required.';
  if (!form.roll_number.trim()) errors.roll_number = 'Roll number is required.';
  if (!form.email.trim()) errors.email = 'Email is required.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    errors.email = 'Enter a valid email address.';
  if (!form.department) errors.department = 'Department is required.';
  if (!form.year_of_study) errors.year_of_study = 'Year of study is required.';
  if (form.phone && form.phone.trim() && !/^[+\d][\d\s-]{6,15}$/.test(form.phone.trim()))
    errors.phone = 'Enter a valid phone number.';
  return errors;
}

export default function Students() {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [departments, setDepartments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof StudentForm, string>>>({});
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = () => {
    Promise.all([getStudents(), getDepartments()])
      .then(([sts, deps]) => {
        setStudents(sts);
        setDepartments(deps.map((d) => d.name));
      })
      .catch((e) => setError(e.message || 'Failed to load students.'));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!students) return [];
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (q && !s.full_name.toLowerCase().includes(q) && !s.roll_number.toLowerCase().includes(q))
        return false;
      if (deptFilter && s.department !== deptFilter) return false;
      if (yearFilter && s.year_of_study !== Number(yearFilter)) return false;
      return true;
    });
  }, [students, search, deptFilter, yearFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      full_name: s.full_name,
      roll_number: s.roll_number,
      email: s.email,
      phone: s.phone ?? '',
      department: s.department,
      year_of_study: s.year_of_study,
      date_of_birth: s.date_of_birth ?? '',
      gender: s.gender ?? '',
      address: s.address ?? '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(form);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: StudentInput = {
      ...form,
      full_name: form.full_name.trim(),
      roll_number: form.roll_number.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      date_of_birth: form.date_of_birth || null,
      gender: form.gender || null,
      address: form.address.trim() || null,
    };

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      if (editing) {
        await updateStudent(editing.id, payload);
        setNotice(`Student "${payload.full_name}" updated successfully.`);
      } else {
        await addStudent(payload);
        setNotice(`Student "${payload.full_name}" added successfully.`);
      }
      setModalOpen(false);
      load();
    } catch (e: any) {
      const msg: string = e.message || 'Something went wrong.';
      if (msg.toLowerCase().includes('duplicate') && msg.toLowerCase().includes('roll'))
        setFormErrors({ roll_number: 'This roll number is already assigned to another student.' });
      else if (msg.toLowerCase().includes('duplicate') && msg.toLowerCase().includes('email'))
        setFormErrors({ email: 'A student with this email already exists.' });
      else setError(msg);
      setModalOpen(Object.keys(formErrors).length > 0);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setError(null);
    try {
      await deleteStudent(deleting.id);
      setNotice(`Student "${deleting.full_name}" deleted.`);
      setDeleting(null);
      load();
    } catch (e: any) {
      setError(e.message || 'Failed to delete student.');
    } finally {
      setDeleteBusy(false);
    }
  };

  if (!students) return <Spinner label="Loading students..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Student Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {students.length} student{students.length !== 1 ? 's' : ''} enrolled
          </p>
        </div>
        <Button onClick={openAdd}>
          <UserPlus className="w-4 h-4" />
          Add Student
        </Button>
      </div>

      {error && <Alert kind="error" message={error} />}
      {notice && <Alert kind="success" message={notice} />}

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or roll number..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className={inputClass}>
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className={inputClass}>
            <option value="">All Years</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title={students.length === 0 ? 'No students yet' : 'No students match your filters'}
            subtitle={
              students.length === 0
                ? 'Click "Add Student" to create the first record.'
                : 'Try changing the search or filters.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-left text-gray-500">
                  <th className="py-3 px-4 font-medium">Roll No.</th>
                  <th className="py-3 px-4 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Department</th>
                  <th className="py-3 px-4 font-medium">Year</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-gray-600">{s.roll_number}</td>
                    <td className="py-3 px-4 font-medium text-gray-900">{s.full_name}</td>
                    <td className="py-3 px-4 text-gray-700">{s.department}</td>
                    <td className="py-3 px-4 text-gray-700">Year {s.year_of_study}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs">{s.email}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setViewing(s)}
                          className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEdit(s)}
                          className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleting(s)}
                          className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Student — ${editing.roll_number}` : 'Add New Student'}
        onClose={() => setModalOpen(false)}
        wide
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Student Name" required error={formErrors.full_name}>
              <input
                className={inputClass}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="e.g. Aarav Sharma"
              />
            </Field>
            <Field label="Roll Number" required error={formErrors.roll_number}>
              <input
                className={inputClass}
                value={form.roll_number}
                onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                placeholder="e.g. CS2024001"
              />
            </Field>
            <Field label="Email" required error={formErrors.email}>
              <input
                type="email"
                className={inputClass}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@college.edu"
              />
            </Field>
            <Field label="Phone Number" error={formErrors.phone}>
              <input
                className={inputClass}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 9876543210"
              />
            </Field>
            <Field label="Department" required error={formErrors.department}>
              <select
                className={inputClass}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Year of Study" required error={formErrors.year_of_study}>
              <select
                className={inputClass}
                value={form.year_of_study}
                onChange={(e) => setForm({ ...form, year_of_study: Number(e.target.value) })}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date of Birth">
              <input
                type="date"
                className={inputClass}
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              />
            </Field>
            <Field label="Gender">
              <select
                className={inputClass}
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="">Select gender</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Address">
            <textarea
              className={inputClass}
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Full address"
            />
          </Field>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Student'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View modal */}
      <Modal
        open={!!viewing}
        title={`Student Details — ${viewing?.roll_number ?? ''}`}
        onClose={() => setViewing(null)}
      >
        {viewing && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[
              ['Name', viewing.full_name],
              ['Roll Number', viewing.roll_number],
              ['Email', viewing.email],
              ['Phone', viewing.phone || '—'],
              ['Department', viewing.department],
              ['Year of Study', `Year ${viewing.year_of_study}`],
              ['Date of Birth', viewing.date_of_birth || '—'],
              ['Gender', viewing.gender || '—'],
              ['Address', viewing.address || '—'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-gray-500">{label}</dt>
                <dd className="font-medium text-gray-900">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={!!deleting}
        title="Delete Student"
        onClose={() => setDeleting(null)}
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to delete <strong>{deleting?.full_name}</strong> ({deleting?.roll_number})?
          {isDemoMode ? '' : ' This also removes their attendance and marks records.'}
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={deleteBusy}>
            {deleteBusy ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
