const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { User } = require('../models');
const { jwtSecret, jwtExpires, loginLimit } = require('../config/env');
const { body } = require('../middleware/validate');
const { HttpError } = require('../middleware/errors');
const { authenticate } = require('../middleware/auth');
const accounts = require('../services/accounts');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: loginLimit, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Shumë tentime. Provoni përsëri pas 15 minutash.' },
});
// Krahasohet edhe kur email-i nuk ekziston, që koha e përgjigjes të mos e tregojë këtë
const dummyHash = bcrypt.hashSync('llogari-joekzistuese', 10);

router.post('/login', limiter, body('login'), async (req, res) => {
  const user = await User.scope('withPassword').findOne({ where: { email: req.body.email } });
  const ok = await bcrypt.compare(req.body.password, user ? user.password_hash : dummyHash);
  if (!user || !ok) throw new HttpError(401, 'Email-i ose fjalëkalimi është i gabuar.');
  const token = jwt.sign({ id: user.id, role: user.role }, jwtSecret, { algorithm: 'HS256', expiresIn: jwtExpires });
  res.json({ token, user: { id: user.id, firstname: user.firstname, lastname: user.lastname, role: user.role } });
});

// Regjistrimi publik krijon vetëm studentë; roli nuk lexohet nga kërkesa
router.post('/register', limiter, body('register'), async (req, res) => {
  const { password, ...person } = req.body;
  const { user } = await accounts.createAccount('student', {
    ...person, numri_studentit: accounts.newStudentNumber(), programi: 'I pacaktuar', viti_studimit: 1,
  }, password);
  res.status(201).json({ email: user.email, message: 'Llogaria u krijua me sukses.' });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) throw new HttpError(401, 'Llogaria nuk ekziston më.');
  res.json(user);
});

router.put('/password', authenticate, limiter, body('changePassword'), async (req, res) => {
  const user = await User.scope('withPassword').findByPk(req.user.id);
  if (!user || !await bcrypt.compare(req.body.current, user.password_hash)) throw new HttpError(400, 'Fjalëkalimi aktual është i gabuar.');
  await user.update({ password_hash: await accounts.hash(req.body.password) });
  res.json({ message: 'Fjalëkalimi u ndryshua.' });
});

module.exports = router;
