// Gjithçka këtu i përket profesorit të kyçur; pid vjen nga token-i
const router = require('express').Router();
const { professor } = require('../middleware/auth');
const { body, id } = require('../middleware/validate');
const { HttpError } = require('../middleware/errors');
const { Course, Announcement } = require('../models');
const { select, num } = require('../services/analytics');
const enrollment = require('../services/enrollment');
const grading = require('../services/grading');

router.use(professor);
const pid = (req) => ({ pid: req.professor.id });

router.get('/courses', async (req, res) => {
  const rows = await select(`
    SELECT c.id, c.kodi, c.emertimi, c.kredite, c.kapaciteti, COUNT(e.id) AS te_regjistruar
    FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id AND e.statusi = 'active'
    WHERE c.professor_id = :pid GROUP BY c.id ORDER BY c.emertimi`, pid(req));
  res.json(rows.map((r) => ({ ...r, te_regjistruar: num(r.te_regjistruar) })));
});
router.get('/summary', async (req, res) => {
  const [row] = await select(`
    SELECT (SELECT COUNT(*) FROM courses WHERE professor_id = :pid) AS courses,
           (SELECT COUNT(*) FROM waiting_lists w JOIN courses c ON c.id = w.course_id WHERE c.professor_id = :pid) AS waiting,
           (SELECT COUNT(DISTINCT e.student_id) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.professor_id = :pid) AS students`, pid(req));
  res.json({ courses: num(row.courses), waiting: num(row.waiting), students: num(row.students) });
});
router.get('/activity', async (req, res) => {
  res.json(await select(`
    SELECT ev.event_id, ev.description, ev.occurred_at FROM enrollment_events ev JOIN courses c ON c.id = ev.course_id
    WHERE c.professor_id = :pid ORDER BY ev.occurred_at DESC LIMIT 5`, pid(req)));
});
router.get('/students', async (req, res) => res.json(await grading.enrollments('professor', req.professor.id)));
router.get('/grades', async (req, res) => res.json(await grading.assessments('professor', req.professor.id)));
router.get('/analysis', async (req, res) => res.json(grading.analyse(await grading.enrollments('professor', req.professor.id))));
router.post('/grades', body('assessment'), async (req, res) => {
  res.status(201).json(await enrollment.addAssessment(req.professor, req.body));
});
router.delete('/grades/:id', id, async (req, res) => {
  await enrollment.removeAssessment(req.professor, req.params.id);
  res.json({ message: 'Vlerësimi u fshi.' });
});
router.put('/enrollments/:id/grade', id, body('grade'), async (req, res) => {
  await enrollment.grade(req.professor, req.params.id, req.body.nota);
  res.json({ message: 'Nota u ruajt.' });
});
router.get('/schedule', async (req, res) => {
  res.json(await select(`
    SELECT s.id, c.emertimi, s.dita, TIME_FORMAT(s.ora_fillimit, '%H:%i') AS ora_fillimit,
           TIME_FORMAT(s.ora_mbarimit, '%H:%i') AS ora_mbarimit, s.salla
    FROM schedules s JOIN courses c ON c.id = s.course_id
    WHERE c.professor_id = :pid ORDER BY s.dita, s.ora_fillimit`, pid(req)));
});
router.get('/announcements', async (req, res) => {
  res.json(await select(`
    SELECT a.id, a.titulli, a.permbajtja, a.data_postimit, c.emertimi AS kursi
    FROM announcements a JOIN courses c ON c.id = a.course_id
    WHERE c.professor_id = :pid ORDER BY a.data_postimit DESC`, pid(req)));
});
router.post('/announcements', body('announcement'), async (req, res) => {
  const own = await Course.findOne({ where: { id: req.body.course_id, professor_id: req.professor.id } });
  if (!own) throw new HttpError(403, 'Mund të publikoni vetëm për kurset tuaja.');
  res.status(201).json(await Announcement.create(req.body));
});

module.exports = router;
