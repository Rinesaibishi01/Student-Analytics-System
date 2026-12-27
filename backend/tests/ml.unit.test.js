require('./helpers');
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const ml = require('../services/ml');
const { sequelize } = require('../models');

after(() => sequelize.close());

test('regresioni linear gjen koeficientët e njohur (y = 3 + 2x)', () => {
  const w = ml.fitLinear([1, 2, 3, 4].map((x) => [1, x]), [5, 7, 9, 11], 0);
  assert.ok(Math.abs(w[0] - 3) < 1e-9 && Math.abs(w[1] - 2) < 1e-9);
});

test('regresioni logjistik ndan dy klasa', () => {
  const X = [-3, -2, -1, 1, 2, 3].map((x) => [1, x]);
  const w = ml.fitLogistic(X, [0, 0, 0, 1, 1, 1]);
  assert.ok(w[1] > 0);
});

test('metrikat e klasifikimit përputhen me llogaritjen me dorë', () => {
  const m = ml.classificationMetrics([1, 1, 0, 0], [0.9, 0.4, 0.6, 0.1]);
  assert.deepEqual([m.tp, m.fp, m.fn, m.tn], [1, 1, 1, 1]);
  assert.equal(m.auc, 0.75);
});

test('veçoritë e rrezikut nuk përdorin të ardhmen', () => {
  const f = (y, season, grade) => ({ student_no: 'ST1', course_code: 'A', course_name: 'A', study_year: 1, credits: 6, academic_year: y, season, grade });
  const base = [f('2023-2024', 'Dimëror', 9), f('2023-2024', 'Veror', 5)];
  const [short] = ml.riskSamples(base);
  const [long] = ml.riskSamples([...base, f('2024-2025', 'Dimëror', 5)]);
  assert.deepEqual(short.x, [9, 0, 1, 6, 1]);
  assert.deepEqual(long.x, short.x);
});

test('pa të dhëna të mjaftueshme nuk jepet parashikim', () => {
  assert.equal(ml.forecastDemand([]), null);
  assert.equal(ml.classifyRisk([]), null);
});
