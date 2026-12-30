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

/*
 * Demo mode backing store. Used only when Supabase credentials are not
 * configured, so the UI stays fully functional for demonstration.
 * Data lives in localStorage and survives page reloads.
 */

const KEY = 'sms_demo_data_v1';

interface DemoData {
  students: Student[];
  courses: Course[];
  attendance: AttendanceRecord[];
  marks: MarkRecord[];
  departments: Department[];
  gradingRules: GradingRule[];
}

const uid = () => crypto.randomUUID();

function seed(): DemoData {
  const departments: Department[] = [
    'Computer Science',
    'Information Technology',
    'Electronics',
    'Mechanical',
    'Civil',
  ].map((name) => ({ id: uid(), name, created_at: new Date().toISOString() }));

  const deptId = (name: string) => departments.find((d) => d.name === name)!.id;

  const rawCourses: [string, string, string, number][] = [
    ['CS301', 'Data Structures & Algorithms', 'Computer Science', 4],
    ['CS302', 'Database Management Systems', 'Computer Science', 4],
    ['IT201', 'Web Technologies', 'Information Technology', 3],
    ['EC301', 'Digital Electronics', 'Electronics', 4],
    ['ME101', 'Engineering Mechanics', 'Mechanical', 3],
    ['CS401', 'Machine Learning', 'Computer Science', 4],
  ];
  const courses: Course[] = rawCourses.map(([code, title, dept, credits]) => ({
    id: uid(),
    code,
    title,
    department_id: deptId(dept),
    department_name: dept,
    academic_year: '2025-2026',
    credits,
    description: null,
    created_at: new Date().toISOString(),
  }));

  const rawStudents: [string, string, string, string, number, string, string][] = [
    ['Aarav Sharma', 'CS2024001', 'Computer Science', '2005-03-14', 2, 'Male', '+91 9876543210'],
    ['Diya Patel', 'CS2024002', 'Computer Science', '2005-07-22', 2, 'Female', '+91 9876543211'],
    ['Rohan Mehta', 'IT2024001', 'Information Technology', '2006-01-09', 1, 'Male', '+91 9876543212'],
    ['Ananya Iyer', 'EC2024001', 'Electronics', '2004-11-30', 3, 'Female', '+91 9876543213'],
    ['Karan Singh', 'ME2024001', 'Mechanical', '2006-05-17', 1, 'Male', '+91 9876543214'],
    ['Priya Nair', 'CS2023001', 'Computer Science', '2004-09-05', 3, 'Female', '+91 9876543215'],
    ['Vikram Reddy', 'EC2023001', 'Electronics', '2004-02-19', 3, 'Male', '+91 9876543216'],
    ['Sneha Gupta', 'IT2023001', 'Information Technology', '2004-06-25', 3, 'Female', '+91 9876543217'],
  ];
  const students: Student[] = rawStudents.map(([full_name, roll_number, department, dob, year, gender, phone], i) => ({
    id: uid(),
    full_name,
    roll_number,
    email: `${full_name.toLowerCase().replace(' ', '.')}@college.edu`,
    phone,
    department,
    year_of_study: year,
    date_of_birth: dob,
    gender,
    address: 'Demo address, College Town',
    created_at: new Date(Date.now() - i * 86400000).toISOString(),
  }));

  const attendance: AttendanceRecord[] = [];
  const today = new Date();
  for (let day = 28; day >= 1; day--) {
    const d = new Date(today);
    d.setDate(d.getDate() - day);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue;
    for (const s of students) {
      const cs = courses.filter((c) => c.department_name === s.department);
      for (const c of cs) {
        const present = ((d.getDate() + s.roll_number.charCodeAt(s.roll_number.length - 1)) % 10) < 8;
        attendance.push({
          id: uid(),
          student_id: s.id,
          course_id: c.id,
          subject: c.title,
          attendance_date: d.toISOString().slice(0, 10),
          status: present ? 'present' : 'absent',
        });
      }
    }
  }

  const marks: MarkRecord[] = [];
  for (const s of students) {
    const cs = courses.filter((c) => c.department_name === s.department);
    for (const c of cs) {
      const seedNum = s.roll_number.charCodeAt(s.roll_number.length - 1) + c.code.charCodeAt(2);
      const internal = 32 + (seedNum % 17);
      const semester = 58 + (seedNum % 38);
      marks.push(
        {
          id: uid(),
          student_id: s.id,
          course_id: c.id,
          exam_type: 'internal',
          marks_obtained: internal,
          max_marks: 50,
          percentage: Math.round((internal / 50) * 10000) / 100,
        },
        {
          id: uid(),
          student_id: s.id,
          course_id: c.id,
          exam_type: 'semester',
          marks_obtained: semester,
          max_marks: 100,
          percentage: semester,
        }
      );
    }
  }

  const gradingRules: GradingRule[] = [
    { id: uid(), grade: 'O', min_percentage: 90, remarks: 'Outstanding' },
    { id: uid(), grade: 'A+', min_percentage: 80, remarks: 'Excellent' },
    { id: uid(), grade: 'A', min_percentage: 70, remarks: 'Very Good' },
    { id: uid(), grade: 'B+', min_percentage: 60, remarks: 'Good' },
    { id: uid(), grade: 'B', min_percentage: 50, remarks: 'Above Average' },
    { id: uid(), grade: 'C', min_percentage: 40, remarks: 'Pass' },
    { id: uid(), grade: 'F', min_percentage: 0, remarks: 'Fail' },
  ];

  return { students, courses, attendance, marks, departments, gradingRules };
}

function load(): DemoData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoData;
  } catch {
    // corrupted storage: fall through to reseed
  }
  const fresh = seed();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

function save(data: DemoData) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export const demo = {
  get departments() {
    return load().departments;
  },
  get students() {
    return load().students;
  },
  get courses() {
    return load().courses;
  },
  get attendance() {
    return load().attendance;
  },
  get marks() {
    return load().marks;
  },
  get gradingRules() {
    return load().gradingRules;
  },

  addDepartment(name: string): Department {
    const data = load();
    const dep: Department = { id: uid(), name, created_at: new Date().toISOString() };
    data.departments.push(dep);
    save(data);
    return dep;
  },

  addStudent(input: StudentInput): Student {
    const data = load();
    if (data.students.some((s) => s.roll_number.toLowerCase() === input.roll_number.toLowerCase())) {
      throw new Error(`Roll number "${input.roll_number}" already exists`);
    }
    const s: Student = { ...input, id: uid(), created_at: new Date().toISOString() };
    data.students.push(s);
    save(data);
    return s;
  },

  updateStudent(id: string, input: StudentInput): Student {
    const data = load();
    const existing = data.students.find((s) => s.id === id);
    if (!existing) throw new Error('Student not found');
    if (data.students.some((s) => s.id !== id && s.roll_number.toLowerCase() === input.roll_number.toLowerCase())) {
      throw new Error(`Roll number "${input.roll_number}" already exists`);
    }
    Object.assign(existing, input);
    save(data);
    return existing;
  },

  deleteStudent(id: string) {
    const data = load();
    data.students = data.students.filter((s) => s.id !== id);
    data.attendance = data.attendance.filter((a) => a.student_id !== id);
    data.marks = data.marks.filter((m) => m.student_id !== id);
    save(data);
  },

  addCourse(input: CourseInput): Course {
    const data = load();
    if (data.courses.some((c) => c.code.toLowerCase() === input.code.toLowerCase())) {
      throw new Error(`Course code "${input.code}" already exists`);
    }
    const dep = data.departments.find((d) => d.id === input.department_id);
    const c: Course = {
      ...input,
      id: uid(),
      department_name: dep?.name ?? null,
      created_at: new Date().toISOString(),
    };
    data.courses.push(c);
    save(data);
    return c;
  },

  updateCourse(id: string, input: CourseInput): Course {
    const data = load();
    const existing = data.courses.find((c) => c.id === id);
    if (!existing) throw new Error('Course not found');
    if (data.courses.some((c) => c.id !== id && c.code.toLowerCase() === input.code.toLowerCase())) {
      throw new Error(`Course code "${input.code}" already exists`);
    }
    const dep = data.departments.find((d) => d.id === input.department_id);
    Object.assign(existing, input, { department_name: dep?.name ?? null });
    save(data);
    return existing;
  },

  deleteCourse(id: string) {
    const data = load();
    data.courses = data.courses.filter((c) => c.id !== id);
    save(data);
  },

  markAttendance(
    records: { student_id: string; course_id: string | null; subject: string; attendance_date: string; status: string }[]
  ) {
    const data = load();
    for (const r of records) {
      const existing = data.attendance.find(
        (a) =>
          a.student_id === r.student_id &&
          a.attendance_date === r.attendance_date &&
          a.subject === r.subject
      );
      if (existing) {
        existing.status = r.status as 'present' | 'absent';
      } else {
        data.attendance.push({ ...r, id: uid(), status: r.status as 'present' | 'absent' });
      }
    }
    save(data);
  },

  deleteAttendance(id: string) {
    const data = load();
    data.attendance = data.attendance.filter((a) => a.id !== id);
    save(data);
  },

  saveMark(
    record: { student_id: string; course_id: string; exam_type: string; marks_obtained: number; max_marks: number },
    id?: string
  ) {
    const data = load();
    if (id) {
      const existing = data.marks.find((m) => m.id === id);
      if (!existing) throw new Error('Mark record not found');
      Object.assign(existing, record, {
        percentage: Math.round((record.marks_obtained / record.max_marks) * 10000) / 100,
      });
    } else {
      const existing = data.marks.find(
        (m) =>
          m.student_id === record.student_id &&
          m.course_id === record.course_id &&
          m.exam_type === record.exam_type
      );
      if (existing) {
        Object.assign(existing, record, {
          percentage: Math.round((record.marks_obtained / record.max_marks) * 10000) / 100,
        });
      } else {
        data.marks.push({
          ...record,
          id: uid(),
          exam_type: record.exam_type as 'internal' | 'semester',
          percentage: Math.round((record.marks_obtained / record.max_marks) * 10000) / 100,
        });
      }
    }
    save(data);
  },

  deleteMark(id: string) {
    const data = load();
    data.marks = data.marks.filter((m) => m.id !== id);
    save(data);
  },
};
