// Kurset, semestrat dhe departamentet: leximi për të kyçurit, ndryshimi vetëm për adminin
const express = require('express');
const { Course, Semester, Department } = require('../models');
const { authenticate, admin } = require('../middleware/auth');
const { body, id } = require('../middleware/validate');
const { HttpError } = require('../middleware/errors');
const { select, num } = require('../services/analytics');

function crud(Model, schema, list) {
  const router = express.Router();
  router.get('/', authenticate, list || (async (req, res) => res.json(await Model.findAll({ order: [['id', 'DESC']] }))));
  router.post('/', admin, body(schema), async (req, res) => res.status(201).json(await Model.create(req.body)));
  const find = async (req) => {
    const row = await Model.findByPk(req.params.id);
    if (!row) throw new HttpError(404, 'Shënimi nuk u gjet.');
    return row;
  };
  router.put('/:id', admin, id, body(schema), async (req, res) => res.json(await (await find(req)).update(req.body)));
  router.delete('/:id', admin, id, async (req, res) => {
    await (await find(req)).destroy();
    res.json({ message: 'U fshi me sukses.' });
  });
  return router;
}

// Vendet e zëna numërohen me një pyetje të vetme, jo një pyetje për çdo kurs
const listCourses = async (req, res) => {
  const rows = await select(`
    SELECT c.id, c.kodi, c.emertimi, c.pershkrimi, c.kredite, c.kapaciteti, c.professor_id, c.semester_id,
           u.firstname, u.lastname, s.emertimi AS semestri, s.viti_akademik, COALESCE(e.taken, 0) AS te_regjistruar
    FROM courses c
    LEFT JOIN professors p ON p.id = c.professor_id
    LEFT JOIN users u ON u.id = p.user_id
    LEFT JOIN semesters s ON s.id = c.semester_id
    LEFT JOIN (SELECT course_id, COUNT(*) AS taken FROM enrollments WHERE statusi = 'active' GROUP BY course_id) e ON e.course_id = c.id
    ORDER BY c.emertimi`);
  res.json(rows.map(({ firstname, lastname, ...c }) => ({
    ...c, te_regjistruar: num(c.te_regjistruar), profesori: firstname ? `${firstname} ${lastname}` : null,
  })));
};

module.exports = {
  courses: crud(Course, 'course', listCourses),
  semesters: crud(Semester, 'semester'),
  departments: crud(Department, 'department'),
};
