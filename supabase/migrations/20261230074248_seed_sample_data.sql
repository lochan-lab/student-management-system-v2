/*
# Seed sample data and add search indexes

1. Indexes
- students: index on department, year_of_study, full_name (for search/filter performance).
- attendance: index on student_id and attendance_date.
- marks: index on student_id and course_id.
- courses: index on department_id.

2. Seed Data (idempotent, safe to re-run)
- 5 departments: Computer Science, Information Technology, Electronics, Mechanical, Civil.
- Default grading scale (configurable in-app): O>=90, A+>=80, A>=70, B+>=60, B>=50, C>=40, F<40.
- 8 sample students across departments/years with realistic Indian college-style roll numbers.
- 6 courses (one per department mostly) mapped to departments and academic year 2025-2026.
- ~4 weeks of attendance history per student per course subject (randomized but deterministic-ish mix), skipped duplicates via ON CONFLICT DO NOTHING.
- Internal + semester marks for each student in each course.

3. Security
- No policy changes. Seeds run as the migration executor (privileged), unaffected by RLS.

4. Important Notes
- All inserts use ON CONFLICT DO NOTHING keyed on unique constraints so re-running never duplicates.
- Row references use stable business keys (roll_number, course code, grade) instead of generated ids.
*/

CREATE INDEX IF NOT EXISTS idx_students_department ON students(department);
CREATE INDEX IF NOT EXISTS idx_students_year ON students(year_of_study);
CREATE INDEX IF NOT EXISTS idx_students_name ON students(full_name);
CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(attendance_date);
CREATE INDEX IF NOT EXISTS idx_marks_student ON marks(student_id);
CREATE INDEX IF NOT EXISTS idx_marks_course ON marks(course_id);
CREATE INDEX IF NOT EXISTS idx_courses_department ON courses(department_id);

INSERT INTO departments (name) VALUES
  ('Computer Science'),
  ('Information Technology'),
  ('Electronics'),
  ('Mechanical'),
  ('Civil')
ON CONFLICT (name) DO NOTHING;

INSERT INTO grading_rules (grade, min_percentage, remarks) VALUES
  ('O', 90, 'Outstanding'),
  ('A+', 80, 'Excellent'),
  ('A', 70, 'Very Good'),
  ('B+', 60, 'Good'),
  ('B', 50, 'Above Average'),
  ('C', 40, 'Pass'),
  ('F', 0, 'Fail')
ON CONFLICT (grade) DO NOTHING;

INSERT INTO students (full_name, roll_number, email, phone, department, year_of_study, date_of_birth, gender, address) VALUES
  ('Aarav Sharma', 'CS2024001', 'aarav.sharma@college.edu', '+91 9876543210', 'Computer Science', 2, '2005-03-14', 'Male', '12 MG Road, Bengaluru, Karnataka 560001'),
  ('Diya Patel', 'CS2024002', 'diya.patel@college.edu', '+91 9876543211', 'Computer Science', 2, '2005-07-22', 'Female', '45 Lake View, Pune, Maharashtra 411001'),
  ('Rohan Mehta', 'IT2024001', 'rohan.mehta@college.edu', '+91 9876543212', 'Information Technology', 1, '2006-01-09', 'Male', '78 Hill Street, Mumbai, Maharashtra 400001'),
  ('Ananya Iyer', 'EC2024001', 'ananya.iyer@college.edu', '+91 9876543213', 'Electronics', 3, '2004-11-30', 'Female', '9 Temple Road, Chennai, Tamil Nadu 600001'),
  ('Karan Singh', 'ME2024001', 'karan.singh@college.edu', '+91 9876543214', 'Mechanical', 1, '2006-05-17', 'Male', '23 Fort Avenue, Jaipur, Rajasthan 302001'),
  ('Priya Nair', 'CS2023001', 'priya.nair@college.edu', '+91 9876543215', 'Computer Science', 3, '2004-09-05', 'Female', '67 Beach Road, Kochi, Kerala 682001'),
  ('Vikram Reddy', 'EC2023001', 'vikram.reddy@college.edu', '+91 9876543216', 'Electronics', 3, '2004-02-19', 'Male', '31 Station Road, Hyderabad, Telangana 500001'),
  ('Sneha Gupta', 'IT2023001', 'sneha.gupta@college.edu', '+91 9876543217', 'Information Technology', 3, '2004-06-25', 'Female', '88 Park Lane, Delhi 110001')
ON CONFLICT (roll_number) DO NOTHING;

INSERT INTO courses (code, title, department_id, academic_year, credits, description)
SELECT c.code, c.title, d.id, c.academic_year, c.credits, c.description
FROM (VALUES
  ('CS301', 'Data Structures & Algorithms', 'Computer Science', '2025-2026', 4, 'Core data structures: arrays, trees, graphs, sorting and algorithm analysis.'),
  ('CS302', 'Database Management Systems', 'Computer Science', '2025-2026', 4, 'Relational model, SQL, normalization, transactions and indexing.'),
  ('IT201', 'Web Technologies', 'Information Technology', '2025-2026', 3, 'HTML, CSS, JavaScript, React and modern web application development.'),
  ('EC301', 'Digital Electronics', 'Electronics', '2025-2026', 4, 'Logic gates, flip-flops, counters, microprocessor fundamentals.'),
  ('ME101', 'Engineering Mechanics', 'Mechanical', '2025-2026', 3, 'Statics, dynamics, forces and equilibrium in mechanical systems.'),
  ('CS401', 'Machine Learning', 'Computer Science', '2025-2026', 4, 'Supervised and unsupervised learning, neural networks, model evaluation.')
) AS c(code, title, department, academic_year, credits, description)
JOIN departments d ON d.name = c.department
ON CONFLICT (code) DO NOTHING;

-- Attendance history: last 28 days (weekdays only) for each student in each course of their department
INSERT INTO attendance (student_id, course_id, subject, attendance_date, status)
SELECT s.id,
       c.id,
       c.title,
       d::date,
       CASE WHEN (s.roll_number || d::text) ~ '[02468]$' THEN 'present' ELSE CASE WHEN (extract(day FROM d)::int + length(s.roll_number)) % 10 < 8 THEN 'present' ELSE 'absent' END END
FROM students s
JOIN courses c ON c.department_id = (SELECT id FROM departments WHERE name = s.department)
CROSS JOIN generate_series(
  (now() - interval '28 days')::date,
  (now() - interval '1 day')::date,
  '1 day'
) AS d
WHERE extract(isodow FROM d) < 6
ON CONFLICT (student_id, attendance_date, subject) DO NOTHING;

-- Marks: internal (out of 50) + semester (out of 100) per student per course
INSERT INTO marks (student_id, course_id, exam_type, marks_obtained, max_marks)
SELECT s.id, c.id, 'internal',
       32 + (length(s.roll_number) * 7 + length(c.code) * 13) % 17,
       50
FROM students s
JOIN courses c ON c.department_id = (SELECT id FROM departments WHERE name = s.department)
ON CONFLICT (student_id, course_id, exam_type) DO NOTHING;

INSERT INTO marks (student_id, course_id, exam_type, marks_obtained, max_marks)
SELECT s.id, c.id, 'semester',
       58 + (length(s.roll_number) * 11 + length(c.code) * 17) % 38,
       100
FROM students s
JOIN courses c ON c.department_id = (SELECT id FROM departments WHERE name = s.department)
ON CONFLICT (student_id, course_id, exam_type) DO NOTHING;
