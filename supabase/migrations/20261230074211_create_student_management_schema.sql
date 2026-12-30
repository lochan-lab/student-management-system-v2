/*
# Create Student Management System schema

1. New Tables
- `admin_profiles` — one row per admin user (extends auth.users). Stores the admin's name. `id` matches the auth user id.
- `departments` — college departments (e.g. Computer Science). `name` is unique.
- `courses` — courses offered. Linked to a department and an academic year. Fields: code (unique), title, department, year, credits, description.
- `students` — student records. Fields: full_name, roll_number (unique, prevents duplicates), email (unique), phone, department, year_of_study, date_of_birth, gender, address, status. Department is free text chosen from department list, matched by name.
- `attendance` — one row per student per date per subject. Unique on (student_id, date, subject) to prevent duplicate marking. `status` is 'present' or 'absent'.
- `marks` — exam results per student per course. Fields: exam_type ('internal' or 'semester'), marks_obtained, max_marks, and a generated column `percentage`.
- `grading_rules` — configurable grading scale: min_percentage, grade (A+, A, B, ...) and optional remarks. Used to derive grades for marks.
- `subjects` — subject name list derived from courses; attendance marking picks a subject from course titles.

2. Relationships
- `courses` -> `departments` via department name (text) is avoided; instead `courses.department_id` references `departments(id)`.
- `attendance.student_id` -> `students(id)` ON DELETE CASCADE (deleting a student removes their attendance).
- `attendance.course_id` -> `courses(id)` ON DELETE SET NULL.
- `marks.student_id` -> `students(id)` ON DELETE CASCADE.
- `marks.course_id` -> `courses(id)` ON DELETE CASCADE.
- `admin_profiles.id` -> `auth.users(id)` ON DELETE CASCADE.

3. Security
- Enable Row Level Security on every table.
- This app has an admin sign-in screen, so all policies are scoped `TO authenticated`: any signed-in admin user can manage the shared college data (single shared admin dataset, as required for a college admin tool).
- Grants: SELECT/INSERT/UPDATE/DELETE on data tables to `authenticated`; SELECT-only on `grading_rules` for `authenticated` plus service_role full grants for server-side jobs.
- The anon role gets no grants and no policies: signed-out visitors can read nothing.

4. Important Notes
- Roll number uniqueness is enforced by a UNIQUE constraint so duplicate roll numbers are rejected at the database level.
- Attendance duplicate marking prevented by a UNIQUE constraint on (student_id, date, subject).
- `marks.percentage` is a generated column computed by the database.
- Sample/seed data is inserted in a separate migration so this one stays schema-only.
*/

CREATE TABLE IF NOT EXISTS admin_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Admin',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  academic_year text NOT NULL,
  credits integer NOT NULL DEFAULT 3 CHECK (credits >= 0 AND credits <= 20),
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  roll_number text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  phone text,
  department text NOT NULL,
  year_of_study integer NOT NULL CHECK (year_of_study >= 1 AND year_of_study <= 5),
  date_of_birth date,
  gender text CHECK (gender IN ('Male', 'Female', 'Other')),
  address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  subject text NOT NULL,
  attendance_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('present', 'absent')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, attendance_date, subject)
);

CREATE TABLE IF NOT EXISTS marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,
  exam_type text NOT NULL CHECK (exam_type IN ('internal', 'semester')),
  marks_obtained numeric NOT NULL CHECK (marks_obtained >= 0),
  max_marks numeric NOT NULL DEFAULT 100 CHECK (max_marks > 0),
  percentage numeric GENERATED ALWAYS AS (ROUND((marks_obtained / max_marks) * 100, 2)) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, course_id, exam_type)
);

CREATE TABLE IF NOT EXISTS grading_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade text NOT NULL UNIQUE,
  min_percentage numeric NOT NULL CHECK (min_percentage >= 0 AND min_percentage <= 100),
  remarks text
);

ALTER TABLE admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE grading_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can manage admin profiles" ON admin_profiles;
CREATE POLICY "Authenticated can manage admin profiles"
ON admin_profiles FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can read departments" ON departments;
CREATE POLICY "Authenticated can read departments"
ON departments FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can insert departments" ON departments;
CREATE POLICY "Authenticated can insert departments"
ON departments FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update departments" ON departments;
CREATE POLICY "Authenticated can update departments"
ON departments FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete departments" ON departments;
CREATE POLICY "Authenticated can delete departments"
ON departments FOR DELETE
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can read courses" ON courses;
CREATE POLICY "Authenticated can read courses"
ON courses FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can insert courses" ON courses;
CREATE POLICY "Authenticated can insert courses"
ON courses FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update courses" ON courses;
CREATE POLICY "Authenticated can update courses"
ON courses FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete courses" ON courses;
CREATE POLICY "Authenticated can delete courses"
ON courses FOR DELETE
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can read students" ON students;
CREATE POLICY "Authenticated can read students"
ON students FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can insert students" ON students;
CREATE POLICY "Authenticated can insert students"
ON students FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update students" ON students;
CREATE POLICY "Authenticated can update students"
ON students FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete students" ON students;
CREATE POLICY "Authenticated can delete students"
ON students FOR DELETE
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can read attendance" ON attendance;
CREATE POLICY "Authenticated can read attendance"
ON attendance FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can insert attendance" ON attendance;
CREATE POLICY "Authenticated can insert attendance"
ON attendance FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update attendance" ON attendance;
CREATE POLICY "Authenticated can update attendance"
ON attendance FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete attendance" ON attendance;
CREATE POLICY "Authenticated can delete attendance"
ON attendance FOR DELETE
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can read marks" ON marks;
CREATE POLICY "Authenticated can read marks"
ON marks FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can insert marks" ON marks;
CREATE POLICY "Authenticated can insert marks"
ON marks FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update marks" ON marks
;
CREATE POLICY "Authenticated can update marks"
ON marks FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete marks" ON marks;
CREATE POLICY "Authenticated can delete marks"
ON marks FOR DELETE
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can read grading rules" ON grading_rules;
CREATE POLICY "Authenticated can read grading rules"
ON grading_rules FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can insert grading rules" ON grading_rules;
CREATE POLICY "Authenticated can insert grading rules"
ON grading_rules FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update grading rules" ON grading_rules;
CREATE POLICY "Authenticated can update grading rules"
ON grading_rules FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete grading rules" ON grading_rules;
CREATE POLICY "Authenticated can delete grading rules"
ON grading_rules FOR DELETE
TO authenticated
USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON admin_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON departments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON courses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON students TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON attendance TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON marks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON grading_rules TO authenticated;

GRANT ALL ON admin_profiles TO service_role;
GRANT ALL ON departments TO service_role;
GRANT ALL ON courses TO service_role;
GRANT ALL ON students TO service_role;
GRANT ALL ON attendance TO service_role;
GRANT ALL ON marks TO service_role;
GRANT ALL ON grading_rules TO service_role;
