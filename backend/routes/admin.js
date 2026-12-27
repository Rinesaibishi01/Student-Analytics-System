const fs = require('fs/promises');
const path = require('path');
const express = require('express');
const { z } = require('zod');
const { admin } = require('../middleware/auth');
const { body, id } = require('../middleware/validate');
const { HttpError } = require('../middleware/errors');
const { Course, Schedule, User, EtlRun, EtlReject } = require('../models');
const { select, num, overview } = require('../services/analytics');
const enrollment = require('../services/enrollment');
const { runEtl } = require('../services/etl');
const ml = require('../services/ml');
const grading = require('../services/grading');
const accounts = require('../services/accounts');

const router = express.Router();
router.use(admin);

// ----- Paneli -----
router.get('/dashboard', async (req, res) => {
  const months = req.query.months === '12' ? 12 : 6;
  const [totals] = await select(`
    SELECT (SELECT COUNT(*) FROM students) AS students, (SELECT COUNT(*) FROM courses) AS courses,
           (SELECT COUNT(*) FROM enrollments) AS enrollments, (SELECT COUNT(*) FROM professors) AS professors, (SELECT COUNT(*) FROM assessments) AS assessments`);
  const rows = await select(`
    SELECT DATE_FORMAT(data_regjistrimit, '%Y-%m') AS month, COUNT(*) AS total FROM enrollments
    WHERE data_regjistrimit >= DATE_SUB(DATE_FORMAT(NOW(), '%Y-%m-01'), INTERVAL :back MONTH) GROUP BY month`, { back: months - 1 });
  const found = new Map(rows.map((r) => [r.month, num(r.total)]));
  const now = new Date();
  // Muajt pa regjistrime shfaqen me 0
  const monthly = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { month, total: found.get(month) || 0 };
  });
  const activity = await select('SELECT event_id, type, description, occurred_at FROM enrollment_events ORDER BY occurred_at DESC LIMIT 5');
  res.json({ totals: Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, num(v)])), monthly, activity });
});

// ----- Lista e pritjes -----
router.get('/waiting-list', async (req, res) => {
  const rows = await select(`
    SELECT w.id, w.data_aplikimit, u.firstname, u.lastname, s.numri_studentit, c.emertimi, c.kapaciteti,
           (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.statusi = 'active') AS te_regjistruar
    FROM waiting_lists w JOIN students s ON s.id = w.student_id JOIN users u ON u.id = s.user_id JOIN courses c ON c.id = w.course_id
    ORDER BY w.data_aplikimit`);
  res.json(rows.map((r) => ({ ...r, vende_te_lira: Math.max(0, r.kapaciteti - num(r.te_regjistruar)) })));
});
router.post('/waiting-list/:id/approve', id, async (req, res) => {
  await enrollment.approve(req.params.id);
  res.json({ message: 'Studenti u regjistrua në kurs.' });
});
router.delete('/waiting-list/:id', id, async (req, res) => {
  await enrollment.reject(req.params.id);
  res.json({ message: 'Kërkesa u refuzua.' });
});

// ----- Notat -----
router.get('/grades', async (req, res) => res.json(await grading.assessments('all')));
router.get('/grades/analysis', async (req, res) => res.json(grading.analyse(await grading.enrollments('all'))));

// ----- Përdoruesit -----
router.get('/users', async (req, res) => {
  res.json(await User.findAll({ attributes: ['id', 'firstname', 'lastname', 'email', 'role'], order: [['id', 'ASC']] }));
});
router.post('/users/:id/password', id, async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) throw new HttpError(404, 'Përdoruesi nuk u gjet.');
  const temporaryPassword = accounts.temporaryPassword();
  await user.update({ password_hash: await accounts.hash(temporaryPassword) });
  res.json({ email: user.email, temporaryPassword });
});

// ----- Orari -----
router.get('/schedules', async (req, res) => {
  res.json(await select(`
    SELECT s.id, s.dita, TIME_FORMAT(s.ora_fillimit, '%H:%i') AS ora_fillimit, TIME_FORMAT(s.ora_mbarimit, '%H:%i') AS ora_mbarimit,
           s.salla, c.emertimi, CONCAT(u.firstname, ' ', u.lastname) AS profesori
    FROM schedules s JOIN courses c ON c.id = s.course_id
    LEFT JOIN professors p ON p.id = c.professor_id LEFT JOIN users u ON u.id = p.user_id
    ORDER BY s.dita, s.ora_fillimit`));
});
router.delete('/schedules/:id', id, async (req, res) => {
  if (!await Schedule.destroy({ where: { id: req.params.id } })) throw new HttpError(404, 'Orari nuk u gjet.');
  res.json({ message: 'Orari u fshi.' });
});
router.post('/schedules', body('schedule'), async (req, res) => {
  const { course_id, dita, ora_fillimit, ora_mbarimit, salla } = req.body;
  const course = await Course.findByPk(course_id);
  if (!course) throw new HttpError(404, 'Kursi nuk u gjet.');
  const clash = await select(`
    SELECT s.id FROM schedules s JOIN courses c ON c.id = s.course_id
    WHERE s.dita = :dita AND s.ora_fillimit < :mbarimi AND s.ora_mbarimit > :fillimi
      AND (s.salla = :salla OR c.professor_id = :prof) LIMIT 1`,
  { dita, mbarimi: ora_mbarimit, fillimi: ora_fillimit, salla, prof: course.professor_id });
  if (clash.length) throw new HttpError(409, 'Salla ose profesori është i zënë në këtë orar.');
  res.status(201).json(await Schedule.create(req.body));
});

// ----- ETL -----
const DATASET = path.join(__dirname, '..', 'data', 'enrollments_raw.csv');
router.post('/etl/run', async (req, res) => {
  res.status(201).json(await runEtl(await fs.readFile(DATASET, 'utf8'), 'enrollments_raw.csv'));
});
router.post('/etl/upload', express.text({ type: ['text/csv', 'text/plain'], limit: '5mb' }), async (req, res) => {
  if (typeof req.body !== 'string' || !req.body.trim()) throw new HttpError(400, 'Dërgoni një skedar CSV.');
  res.status(201).json(await runEtl(req.body, 'Ngarkim nga admini'));
});
router.get('/etl/runs', async (req, res) => {
  res.json(await EtlRun.findAll({ order: [['id', 'DESC']], limit: 10 }));
});
router.get('/etl/runs/:id/rejects', id, async (req, res) => {
  const rows = await EtlReject.findAll({ where: { run_id: req.params.id }, order: [['line_no', 'ASC']], limit: 200 });
  const reasons = await select('SELECT reason, COUNT(*) AS total FROM etl_rejects WHERE run_id = :run GROUP BY reason ORDER BY total DESC', { run: req.params.id });
  res.json({ reasons: reasons.map((r) => ({ ...r, total: num(r.total) })), rows });
});

// ----- Analitika dhe ML -----
const filter = z.object({
  year: z.string().regex(/^\d{4}-\d{4}$/).optional(),
  season: z.enum(['Dimëror', 'Veror']).optional(),
  program: z.string().max(100).optional(),
});
router.get('/analytics/overview', async (req, res) => {
  const parsed = filter.safeParse(Object.fromEntries(Object.entries(req.query).filter(([, v]) => v !== '')));
  if (!parsed.success) throw new HttpError(400, 'Filtër i pavlefshëm.');
  res.json(await overview(parsed.data));
});
router.get('/analytics/models', async (req, res) => {
  const [forecast, risk, associations] = await Promise.all([ml.forecast(), ml.risk(), ml.associations()]);
  res.json({ forecast, risk, associations });
});

module.exports = router;
