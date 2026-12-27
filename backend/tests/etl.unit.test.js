require('./helpers');
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { cleanRow, parseDate, transform, COLUMNS } = require('../services/etl');
const { sequelize } = require('../models');

after(() => sequelize.close());

const good = {
  student_no: 'ST1001', program: 'CS', study_year: '2', course_code: 'cs101', course_name: 'Programimi  I', credits: '6',
  capacity: '90', academic_year: '2025-2026', season: 'dimëror', enrolled_at: '03.10.2025', grade: '9',
};
const csv = (...rows) => [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => r[c]).join(','))].join('\n');

test('rreshti i vlefshëm standardizohet', () => {
  const { row } = cleanRow(good);
  assert.equal(row.program, 'Shkenca Kompjuterike');
  assert.equal(row.course_code, 'CS101');
  assert.equal(row.course_name, 'Programimi I');
  assert.equal(row.season, 'Dimëror');
  assert.equal(row.enrolled_at, '2025-10-03');
  assert.equal(row.status, 'completed');
});

test('datat: formatet e lejuara dhe datat që nuk ekzistojnë', () => {
  assert.equal(parseDate('2025-10-03'), '2025-10-03');
  assert.equal(parseDate('03/10/2025'), '2025-10-03');
  assert.equal(parseDate('29.02.2024'), '2024-02-29');
  assert.equal(parseDate('29.02.2023'), null);
  assert.equal(parseDate('nesër'), null);
});

for (const [field, value, reason] of [
  ['grade', '11', /Nota/], ['grade', '4', /Nota/], ['grade', '7.5', /Nota/], ['student_no', '', /Numri/], ['study_year', '0', /Viti/],
  ['study_year', '7', /Viti/], ['program', 'Mjekësi', /Program/], ['enrolled_at', '31.02.2024', /Datë/], ['academic_year', '2025-2027', /akademik/],
  ['capacity', '-5', /Kapacitet/], ['season', 'vjeshtë', /Semestër/],
]) {
  test(`refuzohet ${field}="${value}"`, () => assert.match(cleanRow({ ...good, [field]: value }).reason, reason));
}

test('kufijtë e notës 5 dhe 10 pranohen; nota bosh do të thotë aktiv', () => {
  assert.equal(cleanRow({ ...good, grade: '5' }).row.grade, 5);
  assert.equal(cleanRow({ ...good, grade: '10' }).row.grade, 10);
  assert.equal(cleanRow({ ...good, grade: '' }).row.status, 'active');
});

test('dublikatët hiqen edhe kur janë shkruar ndryshe, me numrin e saktë të rreshtit te refuzimet', () => {
  const r = transform(csv(good, { ...good, course_code: ' CS101 ', grade: '6' }, { ...good, grade: '99' }));
  assert.equal(r.read, 3);
  assert.equal(r.duplicates, 1);
  assert.equal(r.rows.length, 1);
  assert.equal(r.rows[0].grade, 9);
  assert.deepEqual(r.rejects.map((x) => x.line_no), [4]);
});

test('kolona që mungon ose skedari bosh japin gabim të qartë', () => {
  assert.throws(() => transform('student_no,program\nST1001,CS'), /Mungojnë kolonat/);
  assert.throws(() => transform(COLUMNS.join(',')), /asnjë rresht/);
});
