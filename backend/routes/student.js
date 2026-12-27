// Gjithçka këtu i përket studentit të kyçur (req.student vjen nga token-i)
const router = require('express').Router();
const { student } = require('../middleware/auth');
const { body, id } = require('../middleware/validate');
const { select, num } = require('../services/analytics');
const enrollment = require('../services/enrollment');
const grading = require('../services/grading');

router.use(student);

router.get('/courses', async (req, res) => res.json(await grading.enrollments('student', req.student.id)));
router.get('/grades', async (req, res) => res.json(await grading.assessments('student', req.student.id)));
router.get('/analysis', async (req, res) => res.json(grading.analyse(await grading.enrollments('student', req.student.id))));
router.get('/summary', async (req, res) => {
  const [row] = await select(`
    SELECT (SELECT COUNT(*) FROM enrollments WHERE student_id = :sid AND statusi = 'active') AS active,
           (SELECT COUNT(*) FROM waiting_lists WHERE student_id = :sid) AS waiting,
           (SELECT COALESCE(SUM(c.kredite), 0) FROM enrollments e JOIN courses c ON c.id = e.course_id
             WHERE e.student_id = :sid AND e.nota >= 6) AS credits,
           (SELECT AVG(nota) FROM enrollments WHERE student_id = :sid) AS average`, { sid: req.student.id });
  res.json({ active: num(row.active), waiting: num(row.waiting), credits: num(row.credits), average: num(row.average) });
});
router.get('/requests', async (req, res) => {
  res.json(await select('SELECT id, course_id FROM waiting_lists WHERE student_id = :sid', { sid: req.student.id }));
});
router.post('/requests', body('courseRequest'), async (req, res) => {
  await enrollment.requestCourse(req.student, req.body.course_id);
  res.status(201).json({ message: 'Kërkesa u dërgua për shqyrtim te administratori.' });
});
router.delete('/enrollments/:id', id, async (req, res) => {
  await enrollment.drop(req.student, req.params.id);
  res.json({ message: 'U çregjistruat nga kursi.' });
});
router.get('/schedule', async (req, res) => {
  res.json(await select(`
    SELECT s.id, s.dita, TIME_FORMAT(s.ora_fillimit, '%H:%i') AS ora_fillimit, TIME_FORMAT(s.ora_mbarimit, '%H:%i') AS ora_mbarimit,
           s.salla, c.emertimi
    FROM schedules s JOIN enrollments e ON e.course_id = s.course_id AND e.statusi = 'active' JOIN courses c ON c.id = s.course_id
    WHERE e.student_id = :sid ORDER BY s.dita, s.ora_fillimit`, { sid: req.student.id }));
});
router.get('/announcements', async (req, res) => {
  res.json(await select(`
    SELECT a.id, a.titulli, a.permbajtja, a.data_postimit, c.emertimi AS kursi
    FROM announcements a JOIN courses c ON c.id = a.course_id JOIN enrollments e ON e.course_id = c.id
    WHERE e.student_id = :sid ORDER BY a.data_postimit DESC`, { sid: req.student.id }));
});

module.exports = router;
