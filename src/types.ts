export interface Student {
  id: string;
  full_name: string;
  roll_number: string;
  email: string;
  phone: string | null;
  department: string;
  year_of_study: number;
  date_of_birth: string | null;
  gender: string | null;
  address: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department_id: string | null;
  department_name?: string | null;
  academic_year: string;
  credits: number;
  description: string | null;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  course_id: string | null;
  subject: string;
  attendance_date: string;
  status: 'present' | 'absent';
}

export interface MarkRecord {
  id: string;
  student_id: string;
  course_id: string | null;
  exam_type: 'internal' | 'semester';
  marks_obtained: number;
  max_marks: number;
  percentage: number | null;
}

export interface GradingRule {
  id: string;
  grade: string;
  min_percentage: number;
  remarks: string | null;
}

export interface Department {
  id: string;
  name: string;
  created_at: string;
}

export type StudentInput = Omit<Student, 'id' | 'created_at'>;

export type StudentForm = {
  [K in keyof StudentInput]: StudentInput[K] extends string | null ? string : StudentInput[K];
};

export type CourseInput = Omit<Course, 'id' | 'created_at' | 'department_name'>;

export type CourseForm = {
  [K in keyof CourseInput]: CourseInput[K] extends string | null ? string : CourseInput[K];
};
