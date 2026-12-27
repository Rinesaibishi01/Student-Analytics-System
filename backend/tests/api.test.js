const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const h = require('./helpers');

const { api, models } = h;
let admin; let s1; let s2; let p1; let p2; let students; let profs; let semester; let course;

before(async () => {
  await h.resetDatabase();
  await h.makeAdmin();
  students = [await h.makeStudent(1), await h.makeStudent(2), await h.makeStudent(3)];
  profs = [await h.makeProfessor(1), await h.makeProfessor(2)];
  [admin, s1, s2, p1, p2] = await Promise.all(['admin', 's1', 's2', 'p1', 'p2'].map((n) => h.login(`${n}@test.com`)));
  semester = (await api.post('/api/semesters').set(admin).send({ emertimi: 'Semestri Dimëror', viti_akademik: '2026-2027' })).body;
  course = (await api.post('/api/courses').set(admin).send({
    kodi: 'cs101', emertimi: 'Programimi I', kredite: 6, kapaciteti: 1, professor_id: profs[0].id, semester_id: semester.id,
  })).body;
});
after(() => models.sequelize.close());

const waitingId = async (studentId) => (await models.WaitingList.findOne({ where: { student_id: studentId } })).id;

// ---------- Siguria ----------
test('çdo rrugë e mbrojtur kërkon token', async () => {
  for (const path of ['/api/students', '/api/professors', '/api/courses', '/api/student/courses', '/api/professor/courses', '/api/admin/dashboard', '/api/admin/analytics/models']) {
    assert.equal((await api.get(path)).status, 401, path);
  }
  assert.equal((await api.delete(`/api/students/${students[0].id}`)).status, 401);
});

test('rolet: studenti dhe profesori nuk hyjnë te admini', async () => {
  for (const who of [s1, p1]) {
    assert.equal((await api.get('/api/students').set(who)).status, 403);
    assert.equal((await api.delete(`/api/courses/${course.id}`).set(who)).status, 403);
    assert.equal((await api.post('/api/admin/etl/run').set(who)).status, 403);
  }
  assert.equal((await api.get('/api/professor/courses').set(s1)).status, 403);
});

test('token i falsifikuar ose i skaduar refuzohet', async () => {
  const forged = jwt.sign({ id: 1, role: 'admin' }, 'celes-tjeter-'.repeat(4));
  const expired = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: -10 });
  for (const t of [forged, expired, 'abc']) {
    assert.equal((await api.get('/api/students').set('Authorization', `Bearer ${t}`)).status, 401);
  }
});

test('fjalëkalimi ruhet si hash dhe nuk kthehet kurrë', async () => {
  const user = await models.User.scope('withPassword').findOne({ where: { email: 's1@test.com' } });
  assert.match(user.password_hash, /^\$2[aby]\$/);
  const res = await api.get('/api/auth/me').set(s1);
  assert.equal(res.status, 200);
  assert.equal('password_hash' in res.body, false);
});

test('kyçja e gabuar jep të njëjtin mesazh për email dhe fjalëkalim', async () => {
  const a = await api.post('/api/auth/login').send({ email: 's1@test.com', password: 'gabim' });
  const b = await api.post('/api/auth/login').send({ email: 'askush@test.com', password: 'gabim' });
  assert.deepEqual([a.status, b.status], [401, 401]);
  assert.equal(a.body.message, b.body.message);
});

test('regjistrimi publik nuk mund të krijojë admin', async () => {
  const res = await api.post('/api/auth/register').send({ firstname: 'I', lastname: 'Ri', email: 'tjeter@test.com', password: 'Fjalekalim123', role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal(res.body.email, 'i.ri@studentix.net', 'email-i i dërguar nga përdoruesi injorohet');
  assert.equal((await models.User.findOne({ where: { email: res.body.email } })).role, 'student');
});

test('SQL injection trajtohet si tekst i zakonshëm', async () => {
  assert.equal((await api.post('/api/auth/login').send({ email: "' OR 1=1 --", password: 'x' })).status, 400);
  const res = await api.get('/api/admin/analytics/overview').query({ program: "x' OR '1'='1" }).set(admin);
  assert.equal(res.status, 200);
  assert.equal(res.body.totals.enrollments, 0);
  assert.equal((await api.delete('/api/students/1%20OR%201=1').set(admin)).status, 400);
});

// ---------- Validimi ----------
test('të dhënat e pavlefshme marrin 400 me mesazh për fushën', async () => {
  const bad = await api.post('/api/courses').set(admin).send({ kodi: 'X', emertimi: 'X', kredite: 0, kapaciteti: 10 });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.details[0].field, 'kredite');
  assert.equal((await api.post('/api/auth/register').send({ firstname: '123', lastname: 'B', password: 'Fjalekalim123' })).status, 400);
  assert.equal((await api.post('/api/auth/register').send({ firstname: 'A', lastname: 'B', password: 'shkurt' })).status, 400);
  assert.equal((await api.post('/api/semesters').set(admin).send({ emertimi: 'X', viti_akademik: '2026-2030' })).status, 400);
  assert.equal((await api.post('/api/courses').set(admin).type('json').send('{prishur')).status, 400);
});

// ---------- CRUD ----------
test('CRUD i plotë për studentin', async () => {
  const data = { firstname: 'Ana', lastname: 'Test', numri_studentit: 'ST777777', programi: 'Shkenca Kompjuterike', viti_studimit: 1 };
  const created = await api.post('/api/students').set(admin).send(data);
  assert.equal(created.status, 201);
  assert.ok(created.body.temporaryPassword.length >= 12);
  assert.equal((await api.post('/api/students').set(admin).send(data)).status, 409);
  assert.equal((await api.put(`/api/students/${created.body.id}`).set(admin).send({ ...data, viti_studimit: 3 })).status, 200);
  const row = (await api.get('/api/students').set(admin)).body.find((s) => s.id === created.body.id);
  assert.equal(row.viti_studimit, 3);
  assert.equal((await api.delete(`/api/students/${created.body.id}`).set(admin)).status, 200);
  assert.equal(await models.User.count({ where: { email: 'ana.test@studentix.net' } }), 0);
  assert.equal((await api.delete(`/api/students/${created.body.id}`).set(admin)).status, 404);
});

test('kur numri i studentit përsëritet, llogaria nuk mbetet përgjysmë', async () => {
  const res = await api.post('/api/students').set(admin).send({ firstname: 'B', lastname: 'C', numri_studentit: 'ST800001', programi: 'X', viti_studimit: 1 });
  assert.equal(res.status, 409);
  assert.equal(await models.User.count({ where: { email: 'b.c@studentix.net' } }), 0);
});

test('email-i krijohet nga emri dhe mbetet unik', async () => {
  const add = (firstname, lastname, n) => api.post('/api/students').set(admin).send({ firstname, lastname, numri_studentit: `ST81000${n}`, programi: 'X', viti_studimit: 1 });
  const a = (await add('Përparim', 'Çela', 1)).body;
  const b = (await add('Perparim', 'Cela', 2)).body;
  const c = (await add('Ana Maria', "O'Đuriq", 3)).body;
  assert.deepEqual([a.email, b.email, c.email], ['perparim.cela@studentix.net', 'perparim.cela2@studentix.net', 'anamaria.oduriq@studentix.net']);
  const edit = (id, lastname, n) => api.put(`/api/students/${id}`).set(admin).send({ firstname: 'Perparim', lastname, numri_studentit: `ST81000${n}`, programi: 'Y', viti_studimit: 2 });
  assert.deepEqual([(await edit(b.id, 'Cela', 2)).body.email, (await edit(b.id, 'Cela', 2)).body.emailChanged], ['perparim.cela2@studentix.net', false]);
  assert.equal((await edit(b.id, 'Hoxha', 2)).body.email, 'perparim.hoxha@studentix.net');
  const prof = await api.post('/api/professors').set(admin).send({ firstname: 'Përparim', lastname: 'Çela' });
  assert.equal(prof.body.email, 'perparim.cela2@studentix.net');
  for (const x of [a, b, c]) await api.delete(`/api/students/${x.id}`).set(admin);
  await api.delete(`/api/professors/${prof.body.id}`).set(admin);
});

test('llogaritë e vjetra kalojnë te formati i ri pa humbur fjalëkalimin', async () => {
  const { user } = await require('../services/accounts').createAccount('student', { firstname: 'Vjetër', lastname: 'Llogari', email: 'student1@studentix.test', numri_studentit: 'ST820001', programi: 'X', viti_studimit: 1 }, h.PASSWORD);
  const others = await models.User.findAll({ where: { role: ['student', 'professor'] } });
  const migrate = require('../scripts/migrate-emails');
  assert.ok(await migrate() >= 1);
  assert.equal(await migrate(), 0, 'herën e dytë nuk ndryshon asgjë');
  assert.equal((await api.post('/api/auth/login').send({ email: 'vjeter.llogari@studentix.net', password: h.PASSWORD })).status, 200);
  // Testet e tjera presin email-at e tyre
  for (const u of others) await models.User.update({ email: u.email }, { where: { id: u.id } });
  await models.User.destroy({ where: { id: user.id } });
});

test('CRUD i departamentit', async () => {
  const d = await api.post('/api/departments').set(admin).send({ emri_departamentit: 'Fizikë', shkurtesa: 'FIZ' });
  assert.equal(d.status, 201);
  assert.equal((await api.put(`/api/departments/${d.body.id}`).set(admin).send({ emri_departamentit: 'Fizikë', shkurtesa: 'F' })).body.shkurtesa, 'F');
  assert.equal((await api.delete(`/api/departments/${d.body.id}`).set(admin)).status, 200);
});

// ---------- Rrjedha e regjistrimit ----------
test('kërkesa, miratimi, kapaciteti, nota dhe çregjistrimi', async () => {
  const ask = (who) => api.post('/api/student/requests').set(who).send({ course_id: course.id });
  assert.equal((await ask(s1)).status, 201);
  assert.equal((await ask(s1)).status, 409, 'kërkesë e dyfishtë');
  assert.equal((await ask(s2)).status, 201);

  assert.equal((await api.post(`/api/admin/waiting-list/${await waitingId(students[0].id)}/approve`).set(admin)).status, 200);
  const full = await api.post(`/api/admin/waiting-list/${await waitingId(students[1].id)}/approve`).set(admin);
  assert.equal(full.status, 409);
  assert.match(full.body.message, /plot/);
  assert.equal((await ask(s1)).status, 409, 'tashmë i regjistruar');

  const [mine] = (await api.get('/api/student/courses').set(s1)).body;
  assert.equal(mine.emertimi, 'Programimi I');
  assert.equal((await api.delete(`/api/student/enrollments/${mine.id}`).set(s2)).status, 404, 'regjistrimi i dikujt tjetër');
  assert.equal((await api.delete(`/api/courses/${course.id}`).set(admin)).status, 409, 'kurs me studentë');

  const grade = (who, nota) => api.put(`/api/professor/enrollments/${mine.id}/grade`).set(who).send({ nota });
  assert.equal((await grade(p2, 9)).status, 404, 'profesor tjetër');
  assert.equal((await grade(p1, 11)).status, 400);
  assert.equal((await grade(p1, 9)).status, 200);
  assert.equal((await api.delete(`/api/student/enrollments/${mine.id}`).set(s1)).status, 409, 'kurs i notuar');
  const summary = (await api.get('/api/student/summary').set(s1)).body;
  assert.deepEqual(summary, { active: 0, waiting: 0, credits: 6, average: 9 });
});

test('vlerësimet: shtim, kufij, pronësi dhe mbyllje', async () => {
  const c = await models.Course.create({ kodi: 'NOTA', emertimi: 'Notat', kredite: 5, kapaciteti: 5, professor_id: profs[0].id });
  const e = await models.Enrollment.create({ student_id: students[0].id, course_id: c.id });
  const add = (who, o) => api.post('/api/professor/grades').set(who).send({ enrollment_id: e.id, lloji: 'Kuiz', pike: 80, data: '2026-01-10', ...o });
  const first = await add(p1);
  assert.equal(first.status, 201);
  assert.equal((await add(p2)).status, 404, 'profesor tjetër');
  assert.equal((await add(s1)).status, 403);
  assert.equal((await add(p1, { pike: 101 })).status, 400);
  assert.equal((await add(p1, { pike: '' })).status, 400, 'bosh nuk është 0');
  assert.equal((await add(p1, { lloji: 'Tjetër' })).status, 400);
  assert.equal((await add(p1, { data: '2999-01-01' })).status, 400);
  assert.equal((await add(p1, { lloji: 'Provim', pike: 50 })).status, 201);

  // (0.2 * 80 + 0.4 * 50) / 0.6 = 60
  const row = (await api.get('/api/professor/students').set(p1)).body.find((x) => x.id === e.id);
  assert.deepEqual([row.vleresime, row.mesatarja, row.nota_sugjeruar], [2, 60, 7]);
  assert.equal((await api.get('/api/student/grades').set(s1)).body.length, 2);
  assert.equal((await api.get('/api/student/grades').set(s2)).body.length, 0, 'studenti sheh vetëm notat e veta');
  assert.equal((await api.delete(`/api/student/enrollments/${e.id}`).set(s1)).status, 409, 'ka vlerësime');
  assert.equal((await api.delete(`/api/professor/grades/${first.body.id}`).set(p2)).status, 404);

  const analysis = (await api.get('/api/admin/grades/analysis').set(admin)).body;
  assert.deepEqual([analysis.mesatarja, analysis.kalueshmeria, analysis.vleresime], [60, 1, 2]);

  assert.equal((await api.put(`/api/professor/enrollments/${e.id}/grade`).set(p1).send({ nota: 7 })).status, 200);
  assert.equal((await add(p1)).status, 409, 'nota është mbyllur');
  assert.equal((await api.delete(`/api/professor/grades/${first.body.id}`).set(p1)).status, 409);
  await e.destroy();
  assert.equal(await models.Assessment.count(), 0);
});

test('admini rikthen fjalëkalimin e një përdoruesi', async () => {
  const user = await models.User.findOne({ where: { email: 'p2@test.com' } });
  assert.equal((await api.post(`/api/admin/users/${user.id}/password`).set(p1)).status, 403);
  const res = await api.post(`/api/admin/users/${user.id}/password`).set(admin);
  assert.equal(res.status, 200);
  assert.equal((await api.post('/api/auth/login').send({ email: 'p2@test.com', password: res.body.temporaryPassword })).status, 200);
  assert.ok((await api.get('/api/admin/users').set(admin)).body.every((u) => !('password_hash' in u)));
});

test('dy miratime njëkohësisht nuk e tejkalojnë kapacitetin', async () => {
  const c = await models.Course.create({ kodi: 'GARA', emertimi: 'Gara', kredite: 5, kapaciteti: 1 });
  const items = await Promise.all(students.map((s) => models.WaitingList.create({ student_id: s.id, course_id: c.id })));
  const results = await Promise.all(items.map((i) => api.post(`/api/admin/waiting-list/${i.id}/approve`).set(admin)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  assert.equal(await models.Enrollment.count({ where: { course_id: c.id } }), 1);
  const list = (await api.get('/api/student/courses').set(s1)).body;
  assert.ok(list.length >= 1);
});

test('studenti mund të çregjistrohet nga kursi i tij aktiv', async () => {
  const c = await models.Course.create({ kodi: 'DROP', emertimi: 'Çregjistrim', kredite: 5, kapaciteti: 5 });
  const e = await models.Enrollment.create({ student_id: students[0].id, course_id: c.id });
  assert.equal((await api.delete(`/api/student/enrollments/${e.id}`).set(s1)).status, 200);
  assert.equal(await models.Enrollment.findByPk(e.id), null);
});

test('orari: përplasja e sallës refuzohet', async () => {
  const send = (o) => api.post('/api/admin/schedules').set(admin).send({ course_id: course.id, dita: 'E Hënë', ora_fillimit: '09:00', ora_mbarimit: '11:00', salla: '101', ...o });
  assert.equal((await send({})).status, 201);
  assert.equal((await send({ ora_fillimit: '10:00', ora_mbarimit: '12:00' })).status, 409);
  assert.equal((await send({ ora_fillimit: '11:00', ora_mbarimit: '12:00' })).status, 201, 'menjëherë pas');
  assert.equal((await send({ ora_fillimit: '15:00', ora_mbarimit: '14:00' })).status, 400);
});

test('njoftimi: vetëm profesori i kursit', async () => {
  const data = { course_id: course.id, titulli: 'Provim', permbajtja: 'E hënë' };
  assert.equal((await api.post('/api/professor/announcements').set(p2).send(data)).status, 403);
  assert.equal((await api.post('/api/professor/announcements').set(p1).send(data)).status, 201);
  assert.equal((await api.get('/api/student/announcements').set(s1)).body[0].titulli, 'Provim');
});

test('kartela e studentit tregon kurset, notat dhe mesataren', async () => {
  const res = await api.get(`/api/students/${students[0].id}`).set(admin);
  assert.equal(res.status, 200);
  assert.equal(res.body.mesatarja, 9);
  assert.equal(res.body.kredite, 6);
  assert.ok(res.body.courses.some((c) => c.kodi === 'CS101' && c.nota === 9));
  assert.equal((await api.get('/api/students/999999').set(admin)).status, 404);
  assert.equal((await api.get(`/api/students/${students[0].id}`).set(s1)).status, 403);
});

test('orari lexohet dhe fshihet vetëm nga admini', async () => {
  const [first] = (await api.get('/api/admin/schedules').set(admin)).body;
  assert.equal(first.ora_fillimit, '09:00');
  assert.equal((await api.delete(`/api/admin/schedules/${first.id}`).set(p1)).status, 403);
  assert.equal((await api.delete(`/api/admin/schedules/${first.id}`).set(admin)).status, 200);
  assert.equal((await api.delete(`/api/admin/schedules/${first.id}`).set(admin)).status, 404);
});

test('ndryshimi i fjalëkalimit kërkon fjalëkalimin aktual', async () => {
  const s3 = await h.login('s3@test.com');
  const change = (current) => api.put('/api/auth/password').set(s3).send({ current, password: 'FjalekalimIRi456' });
  assert.equal((await change('gabim')).status, 400);
  assert.equal((await change(h.PASSWORD)).status, 200);
  assert.equal((await api.post('/api/auth/login').send({ email: 's3@test.com', password: h.PASSWORD })).status, 401);
  assert.equal((await api.post('/api/auth/login').send({ email: 's3@test.com', password: 'FjalekalimIRi456' })).status, 200);
});

// ---------- ETL ----------
test('ETL: ngarkim, refuzime dhe përsëritje pa dublikatë', async () => {
  const head = 'student_no,program,study_year,course_code,course_name,credits,capacity,academic_year,season,enrolled_at,grade';
  const csv = [head,
    'ST5001,CS,1,AA1,Kursi A,6,10,2024-2025,Dimëror,2024-10-01,8',
    'ST5002,CS,1,AA1,Kursi A,6,10,2024-2025,Dimëror,02.10.2024,5',
    'ST5002,CS,1,AA1,Kursi A,6,10,2024-2025,Dimëror,02.10.2024,5',
    'ST5003,CS,1,AA1,Kursi A,6,10,2024-2025,Dimëror,2024-10-01,12'].join('\n');
  const run = () => api.post('/api/admin/etl/upload').set(admin).type('text/csv').send(csv);
  const first = await run();
  assert.equal(first.status, 201);
  assert.deepEqual([first.body.rows_read, first.body.rows_valid, first.body.rows_rejected, first.body.rows_duplicate], [4, 2, 1, 1]);
  const count = await models.EnrollmentFact.count();
  await run();
  assert.equal(await models.EnrollmentFact.count(), count);
  const stat = await models.CourseStat.findOne({ where: { course_code: 'AA1' } });
  assert.deepEqual([stat.enrolled, Number(stat.avg_grade), Number(stat.pass_rate), Number(stat.fill_rate)], [2, 6.5, 0.5, 0.2]);
  const rejects = await api.get(`/api/admin/etl/runs/${first.body.id}/rejects`).set(admin);
  assert.equal(rejects.body.rows[0].line_no, 5);
  // Regjistrimet e platformës hyjnë si burim i dytë
  assert.ok(await models.EnrollmentFact.count({ where: { source: 'db' } }) >= 1);
  assert.equal((await api.post('/api/admin/etl/upload').set(admin).type('text/csv').send('a,b\n1,2')).status, 400);
});

test('analitika filtron dhe paneli kthen numra realë', async () => {
  const all = (await api.get('/api/admin/analytics/overview').set(admin)).body;
  const one = (await api.get('/api/admin/analytics/overview').query({ year: '2024-2025' }).set(admin)).body;
  assert.equal(one.totals.enrollments, 2);
  assert.ok(all.totals.enrollments > 2);
  assert.equal((await api.get('/api/admin/analytics/overview').query({ year: 'abc' }).set(admin)).status, 400);
  const dash = (await api.get('/api/admin/dashboard?months=12').set(admin)).body;
  assert.equal(dash.monthly.length, 12);
  assert.equal(dash.monthly.at(-1).total, await models.Enrollment.count());
  assert.ok(dash.activity.length > 0);
  const m = await api.get('/api/admin/analytics/models').set(admin);
  assert.equal(m.status, 200);
  assert.equal(m.body.forecast, null, 'pa histori të mjaftueshme nuk ka parashikim');
});

test('e njëjta ngjarje e dorëzuar dy herë ruhet një herë', async () => {
  const { handleEvent } = require('../services/events');
  const e = { event_id: '11111111-1111-4111-8111-111111111111', type: 'enrolled', student_id: 1, course_id: 1, description: 'x', occurred_at: new Date().toISOString() };
  await handleEvent(e);
  await handleEvent(e);
  assert.equal(await models.EnrollmentEvent.count({ where: { event_id: e.event_id } }), 1);
});

test('rruga e panjohur jep 404 në JSON', async () => {
  const res = await api.get('/api/nuk-ekziston');
  assert.equal(res.status, 404);
  assert.ok(res.body.message);
});
