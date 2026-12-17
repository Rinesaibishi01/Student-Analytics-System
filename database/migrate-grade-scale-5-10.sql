-- Migrimi i shkalles se notave nga 0-100 ne 5-10. Ekzekutoje vetem nje here.
USE student_analytics;
ALTER TABLE grades DROP CONSTRAINT chk_grade_range, ADD CONSTRAINT chk_grade_range CHECK (grade >= 5 AND grade <= 10);
