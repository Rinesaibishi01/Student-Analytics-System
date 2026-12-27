// Testet përdorin një bazë të veçantë (<DB_NAME>_test), që të dhënat e tua të mos preken.
require('dotenv').config({ quiet: true });
process.env.DB_NAME = `${process.env.DB_NAME || 'studentix'}_test`;
process.env.JWT_SECRET = 'vetem-per-teste-'.repeat(3);
process.env.LOGIN_LIMIT = '1000';
process.env.KAFKA_BROKERS = '';

const mysql = require('mysql2/promise');
const request = require('supertest');
const { db } = require('../config/env');
const app = require('../app');
const models = require('../models');
const { createAccount } = require('../services/accounts');

const PASSWORD = 'Fjalekalim123';
const api = request(app);

async function resetDatabase() {
  const c = await mysql.createConnection({ host: db.host, port: db.port, user: db.user, password: db.password });
  await c.query(`DROP DATABASE IF EXISTS \`${db.name}\``);
  await c.query(`CREATE DATABASE \`${db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await c.end();
  await models.sequelize.sync();
}

async function login(email) {
  const res = await api.post('/api/auth/login').send({ email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`Kyçja dështoi për ${email}: ${res.status}`);
  return { Authorization: `Bearer ${res.body.token}` };
}

const makeStudent = async (n) => (await createAccount('student', {
  firstname: 'Student', lastname: `Nr${n}`, email: `s${n}@test.com`, numri_studentit: `ST80000${n}`, programi: 'Shkenca Kompjuterike', viti_studimit: 2,
}, PASSWORD)).profile;
const makeProfessor = async (n) => (await createAccount('professor', { firstname: 'Prof', lastname: `Nr${n}`, email: `p${n}@test.com` }, PASSWORD)).profile;
const makeAdmin = () => createAccount('admin', { firstname: 'Admin', lastname: 'Test', email: 'admin@test.com' }, PASSWORD);

module.exports = { api, models, resetDatabase, login, makeStudent, makeProfessor, makeAdmin, PASSWORD };
