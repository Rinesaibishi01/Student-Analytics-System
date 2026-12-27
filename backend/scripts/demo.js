// Llogaritë demo: admini, profesorët e "Universiteti Demo" dhe studentët ST900001–ST900040.
// Domeni i email-it nuk mjafton për t'i dalluar, sepse të gjithë përdoruesit kanë @studentix.net.
const { Op } = require('sequelize');
const { User, Student, Professor } = require('../models');

const ADMIN = 'admin@studentix.net';
const UNIVERSITY = 'Universiteti Demo';
const STUDENTS = 40;
const studentNumber = (i) => `ST${900001 + i}`;
const studentNumbers = Array.from({ length: STUDENTS }, (_, i) => studentNumber(i));

async function demoUserIds() {
  const [admins, professors, students] = await Promise.all([
    User.findAll({ where: { email: ADMIN, role: 'admin' } }),
    Professor.findAll({ where: { universiteti: UNIVERSITY } }),
    Student.findAll({ where: { numri_studentit: { [Op.in]: studentNumbers } } }),
  ]);
  return [...admins.map((u) => u.id), ...professors.map((p) => p.user_id), ...students.map((s) => s.user_id)];
}

module.exports = { ADMIN, UNIVERSITY, STUDENTS, studentNumber, studentNumbers, demoUserIds };
