const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const { HttpError } = require('./errors');
const { Student, Professor } = require('../models');

// Verifikon token-in dhe e vendos përdoruesin te req.user
const authenticate = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Duhet të kyçeni.');
  try {
    const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: payload.id, role: payload.role };
  } catch {
    throw new HttpError(401, 'Sesioni ka skaduar. Kyçuni përsëri.');
  }
  next();
};

const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, 'Nuk keni leje për këtë veprim.');
  next();
};

// ID-ja e studentit/profesorit merret nga token-i, kurrë nga kërkesa e klientit
const loadStudent = async (req, res, next) => {
  req.student = await Student.findOne({ where: { user_id: req.user.id } });
  if (!req.student) throw new HttpError(404, 'Profili i studentit nuk u gjet.');
  next();
};
const loadProfessor = async (req, res, next) => {
  req.professor = await Professor.findOne({ where: { user_id: req.user.id } });
  if (!req.professor) throw new HttpError(404, 'Profili i profesorit nuk u gjet.');
  next();
};

module.exports = {
  authenticate,
  admin: [authenticate, allow('admin')],
  student: [authenticate, allow('student'), loadStudent],
  professor: [authenticate, allow('professor'), loadProfessor],
};
