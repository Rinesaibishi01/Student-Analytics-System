-- Te dhena sintetike per demonstrim. Ekzekutoje vetem nje here ne databaze bosh.
USE student_analytics;

INSERT INTO students (first_name, last_name, email) VALUES
('Student', 'Test A', 'student.a@example.com'),
('Student', 'Test B', 'student.b@example.com'),
('Student', 'Test C', 'student.c@example.com');

INSERT INTO courses (course_name, course_code) VALUES
('Bazat e te Dhenave', 'DB101'),
('Programimi ne Web', 'WEB201'),
('Analiza e te Dhenave', 'DA301');

INSERT INTO grades (student_id, course_id, grade)
SELECT s.student_id, c.course_id, v.grade
FROM (
    SELECT 'student.a@example.com' AS email, 'DB101' AS code, 9.00 AS grade UNION ALL
    SELECT 'student.a@example.com', 'WEB201', 8.00 UNION ALL
    SELECT 'student.b@example.com', 'DB101', 5.00 UNION ALL
    SELECT 'student.b@example.com', 'DA301', 10.00 UNION ALL
    SELECT 'student.c@example.com', 'WEB201', 7.00 UNION ALL
    SELECT 'student.c@example.com', 'DA301', 8.00
) AS v
JOIN students s ON s.email = v.email
JOIN courses c ON c.course_code = v.code;
