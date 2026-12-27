const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

const select = (sql, replacements) => sequelize.query(sql, { type: QueryTypes.SELECT, replacements });
const num = (v) => (v === null || v === undefined ? null : Number(v));

// Filtrat ndërtohen me parametra (:year, :season), kurrë me ngjitje teksti nga përdoruesi
function filters({ year, season, program }, withProgram = true) {
  const where = [];
  const values = {};
  if (year) { where.push('academic_year = :year'); values.year = year; }
  if (season) { where.push('season = :season'); values.season = season; }
  if (program && withProgram) { where.push('program = :program'); values.program = program; }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', values };
}

async function overview(query) {
  const f = filters(query);
  const base = 'FROM enrollment_facts';
  const [totals] = await select(`
    SELECT COUNT(*) AS enrollments, COUNT(DISTINCT student_no) AS students, COUNT(DISTINCT course_code) AS courses,
           AVG(grade) AS avg_grade, AVG(CASE WHEN grade IS NULL THEN NULL ELSE grade >= 6 END) AS pass_rate
    ${base} ${f.sql}`, f.values);
  const byTerm = await select(`
    SELECT academic_year, season, COUNT(*) AS enrollments, AVG(grade) AS avg_grade
    ${base} ${f.sql} GROUP BY academic_year, season ORDER BY academic_year, season`, f.values);
  const byCourse = await select(`
    SELECT course_code, MAX(course_name) AS course_name, COUNT(*) AS enrollments, AVG(grade) AS avg_grade,
           AVG(CASE WHEN grade IS NULL THEN NULL ELSE grade >= 6 END) AS pass_rate
    ${base} ${f.sql} GROUP BY course_code ORDER BY enrollments DESC`, f.values);
  const grades = await select(`
    SELECT grade, COUNT(*) AS total ${base} ${f.sql ? `${f.sql} AND` : 'WHERE'} grade IS NOT NULL
    GROUP BY grade ORDER BY grade`, f.values);
  const years = await select('SELECT DISTINCT academic_year FROM enrollment_facts ORDER BY academic_year');
  const programs = await select('SELECT DISTINCT program FROM enrollment_facts ORDER BY program');
  return {
    totals: { enrollments: num(totals.enrollments), students: num(totals.students), courses: num(totals.courses), avg_grade: num(totals.avg_grade), pass_rate: num(totals.pass_rate) },
    byTerm: byTerm.map((r) => ({ term: `${r.season} ${r.academic_year}`, enrollments: num(r.enrollments), avg_grade: num(r.avg_grade) })),
    byCourse: byCourse.map((r) => ({ ...r, enrollments: num(r.enrollments), avg_grade: num(r.avg_grade), pass_rate: num(r.pass_rate) })),
    grades: grades.map((r) => ({ grade: r.grade, total: num(r.total) })),
    options: { years: years.map((r) => r.academic_year), programs: programs.map((r) => r.program) },
  };
}

module.exports = { overview, select, num };
