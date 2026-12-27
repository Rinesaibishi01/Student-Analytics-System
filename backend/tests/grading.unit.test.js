require('./helpers');
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { toGrade, summarize, analyse, WEIGHTS } = require('../services/grading');
const { sequelize } = require('../models');

after(() => sequelize.close());

test('shkalla e notave te kufijtë', () => {
  assert.deepEqual([0, 49.99, 50, 59.99, 60, 89.99, 90, 100].map(toGrade), [5, 5, 6, 6, 7, 9, 10, 10]);
});

test('peshat japin 100% dhe mesatarja ponderohet', () => {
  assert.ok(Math.abs(Object.values(WEIGHTS).reduce((a, b) => a + b) - 1) < 1e-9);
  const all = summarize([{ lloji: 'Kuiz', pike: 60 }, { lloji: 'Kuiz', pike: 80 }, { lloji: 'Detyrë', pike: 90 }, { lloji: 'Projekt', pike: 100 }, { lloji: 'Provim', pike: 50 }]);
  assert.deepEqual(all, { vleresime: 5, mesatarja: 72, nota_sugjeruar: 8 });
  assert.equal(summarize([{ lloji: 'Kuiz', pike: 60 }]).mesatarja, 60);
  assert.equal(summarize([]).mesatarja, null);
});

test('analiza gjen studentët në rrezik dhe nuk ndahet me zero', () => {
  const row = (mesatarja, statusi = 'active') => ({ course_id: 1, emertimi: 'A', vleresime: 1, mesatarja, nota_sugjeruar: toGrade(mesatarja), statusi });
  const a = analyse([row(40), row(80), row(30, 'completed')]);
  assert.deepEqual([a.mesatarja, a.ne_rrezik.length], [50, 1]);
  assert.equal(analyse([]).kalueshmeria, null);
});
