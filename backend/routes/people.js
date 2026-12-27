const express = require('express');
const { Student, Professor, User, Department } = require('../models');
const { admin } = require('../middleware/auth');
const { body, id } = require('../middleware/validate');
const { HttpError } = require('../middleware/errors');
const { select, num } = require('../services/analytics');
const accounts = require('../services/accounts');

const person = (row) => ({ firstname: row.User.firstname, lastname: row.User.lastname, email: row.User.email });

const students = express.Router();
students.use(admin);
const STUDENTS_SQL = `
  SELECT s.id, u.firstname, u.lastname, u.email, s.numri_studentit, s.programi, s.viti_studimit,
         COUNT(e.id) AS kurse, AVG(e.nota) AS mesatarja,
         COALESCE(SUM(CASE WHEN e.nota >= 6 THEN c.kredite ELSE 0 END), 0) AS kredite
  FROM students s JOIN users u ON u.id = s.user_id
  LEFT JOIN enrollments e ON e.student_id = s.id LEFT JOIN courses c ON c.id = e.course_id`;
const toStudent = (r) => ({ ...r, kurse: num(r.kurse), mesatarja: num(r.mesatarja), kredite: num(r.kredite) });
students.get('/', async (req, res) => {
  res.json((await select(`${STUDENTS_SQL} GROUP BY s.id, u.id ORDER BY u.lastname, u.firstname`)).map(toStudent));
});
// Kartela e studentit: të dhënat, kurset dhe notat
students.get('/:id', id, async (req, res) => {
  const [row] = await select(`${STUDENTS_SQL} WHERE s.id = :id GROUP BY s.id, u.id`, { id: req.params.id });
  if (!row) throw new HttpError(404, 'Studenti nuk u gjet.');
  const courses = await select(`
    SELECT e.id, c.kodi, c.emertimi, c.kredite, e.statusi, e.nota, e.data_regjistrimit,
           CONCAT(sem.emertimi, ' ', sem.viti_akademik) AS semestri
    FROM enrollments e JOIN courses c ON c.id = e.course_id LEFT JOIN semesters sem ON sem.id = c.semester_id
    WHERE e.student_id = :id ORDER BY e.data_regjistrimit DESC`, { id: req.params.id });
  res.json({ ...toStudent(row), courses });
});
students.post('/', body('student'), async (req, res) => {
  const { user, profile, temporaryPassword } = await accounts.createAccount('student', req.body);
  res.status(201).json({ id: profile.id, email: user.email, temporaryPassword, message: 'Studenti u shtua.' });
});
students.put('/:id', id, body('student'), async (req, res) => {
  const result = await accounts.updateAccount(Student, req.params.id, req.body);
  res.json({ ...result, message: 'Studenti u përditësua.' });
});
students.delete('/:id', id, async (req, res) => {
  await accounts.deleteAccount(Student, req.params.id);
  res.json({ message: 'Studenti u fshi.' });
});

const professors = express.Router();
professors.use(admin);
professors.get('/', async (req, res) => {
  const rows = await Professor.findAll({ include: [User, Department], order: [['id', 'DESC']] });
  res.json(rows.map((p) => ({
    id: p.id, ...person(p), telefoni: p.telefoni, universiteti: p.universiteti, adresa: p.adresa,
    department_id: p.department_id, departamenti: p.Department?.emri_departamentit ?? null,
  })));
});
professors.post('/', body('professor'), async (req, res) => {
  const { user, profile, temporaryPassword } = await accounts.createAccount('professor', req.body);
  res.status(201).json({ id: profile.id, email: user.email, temporaryPassword, message: 'Profesori u shtua.' });
});
professors.put('/:id', id, body('professor'), async (req, res) => {
  const result = await accounts.updateAccount(Professor, req.params.id, req.body);
  res.json({ ...result, message: 'Profesori u përditësua.' });
});
professors.delete('/:id', id, async (req, res) => {
  await accounts.deleteAccount(Professor, req.params.id);
  res.json({ message: 'Profesori u fshi.' });
});

module.exports = { students, professors };
