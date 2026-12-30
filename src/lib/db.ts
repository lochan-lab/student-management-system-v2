import { supabase, isSupabaseConfigured } from './supabase';
import type {
  Student,
  StudentInput,
  Course,
  CourseInput,
  AttendanceRecord,
  MarkRecord,
  GradingRule,
  Department,
} from '@/types';
import { demo } from './demoData';

export const isDemoMode = !isSupabaseConfigured;

export async function ensureAdminProfile(name: string) {
  if (isDemoMode) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase
    .from('admin_profiles')
    .upsert({ id: user.id, name }, { onConflict: 'id' });
  if (error) throw error;
}

// ---------- Departments ----------

export async function getDepartments(): Promise<Department[]> {
  if (isDemoMode) return demo.departments;
  const { data, error } = await supabase.from('departments').select('*').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function addDepartment(name: string) {
  if (isDemoMode) return demo.addDepartment(name);
  const { data, error } = await supabase.from('departments').insert({ name }).select().single();
  if (error) throw error;
  return data;
}

// ---------- Students ----------

export async function getStudents(): Promise<Student[]> {
  if (isDemoMode) return demo.students;
  const { data, error } = await supabase.from('students').select('*').order('roll_number');
  if (error) throw error;
  return data ?? [];
}

export async function addStudent(input: StudentInput): Promise<Student> {
  if (isDemoMode) return demo.addStudent(input);
  const { data, error } = await supabase.from('students').insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateStudent(id: string, input: StudentInput): Promise<Student> {
  if (isDemoMode) return demo.updateStudent(id, input);
  const { data, error } = await supabase.from('students').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteStudent(id: string) {
  if (isDemoMode) return demo.deleteStudent(id);
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Courses ----------

export async function getCourses(): Promise<Course[]> {
  if (isDemoMode) return demo.courses;
  const { data, error } = await supabase
    .from('courses')
    .select('*, department:departments(name)')
    .order('code');
  if (error) throw error;
  return (data ?? []).map((c: any) => ({
    ...c,
    department_name: c.department?.name ?? null,
  }));
}

export async function addCourse(input: CourseInput): Promise<Course> {
  if (isDemoMode) return demo.addCourse(input);
  const { data, error } = await supabase.from('courses').insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updateCourse(id: string, input: CourseInput): Promise<Course> {
  if (isDemoMode) return demo.updateCourse(id, input);
  const { data, error } = await supabase.from('courses').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteCourse(id: string) {
  if (isDemoMode) return demo.deleteCourse(id);
  const { error } = await supabase.from('courses').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Attendance ----------

export async function getAttendance(): Promise<AttendanceRecord[]> {
  if (isDemoMode) return demo.attendance;
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .order('attendance_date', { ascending: false })
    .limit(5000);
  if (error) throw error;
  return data ?? [];
}

export async function markAttendance(
  records: { student_id: string; course_id: string | null; subject: string; attendance_date: string; status: string }[]
) {
  if (isDemoMode) return demo.markAttendance(records);
  const { error } = await supabase.from('attendance').upsert(records, {
    onConflict: 'student_id,attendance_date,subject',
  });
  if (error) throw error;
}

export async function deleteAttendance(id: string) {
  if (isDemoMode) return demo.deleteAttendance(id);
  const { error } = await supabase.from('attendance').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Marks ----------

export async function getMarks(): Promise<MarkRecord[]> {
  if (isDemoMode) return demo.marks;
  const { data, error } = await supabase.from('marks').select('*').order('created_at');
  if (error) throw error;
  return data ?? [];
}

export async function saveMark(
  record: {
    student_id: string;
    course_id: string;
    exam_type: string;
    marks_obtained: number;
    max_marks: number;
  },
  id?: string
) {
  if (isDemoMode) return demo.saveMark(record, id);
  if (id) {
    const { error } = await supabase.from('marks').update(record).eq('id', id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('marks').upsert(record, {
      onConflict: 'student_id,course_id,exam_type',
    });
    if (error) throw error;
  }
}

export async function deleteMark(id: string) {
  if (isDemoMode) return demo.deleteMark(id);
  const { error } = await supabase.from('marks').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Grading ----------

export async function getGradingRules(): Promise<GradingRule[]> {
  if (isDemoMode) return demo.gradingRules;
  const { data, error } = await supabase
    .from('grading_rules')
    .select('*')
    .order('min_percentage', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export function gradeFor(percentage: number, rules: GradingRule[]): GradingRule | undefined {
  return [...rules]
    .sort((a, b) => b.min_percentage - a.min_percentage)
    .find((r) => percentage >= r.min_percentage);
}
