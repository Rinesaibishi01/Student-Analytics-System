const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { version } = require('./package.json');
const { corsOrigins, trustProxy } = require('./config/env');
const { sequelize, Student, Professor, Course, Department } = require('./models');
const { notFound, errorHandler } = require('./middleware/errors');
const people = require('./routes/people');
const catalog = require('./routes/catalog');

const app = express();
app.disable('x-powered-by');
// Pas nginx-it, IP-ja e vërtetë vjen nga X-Forwarded-For (duhet për kufirin e tentimeve)
if (trustProxy) app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: corsOrigins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res) => {
  await sequelize.authenticate();
  res.json({ status: 'ok', version });
});
// Publike: vetëm numra të përgjithshëm për ballinën, pa të dhëna personale
app.get('/api/stats', async (req, res) => {
  const [students, professors, courses, departments] = await Promise.all([Student, Professor, Course, Department].map((m) => m.count()));
  res.json({ students, professors, courses, departments });
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/students', people.students);
app.use('/api/professors', people.professors);
app.use('/api/courses', catalog.courses);
app.use('/api/semesters', catalog.semesters);
app.use('/api/departments', catalog.departments);
app.use('/api/student', require('./routes/student'));
app.use('/api/professor', require('./routes/professor'));
app.use('/api/admin', require('./routes/admin'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
