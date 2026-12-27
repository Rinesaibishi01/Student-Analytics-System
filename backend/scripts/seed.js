// Të dhëna demo SINTETIKE për platformën. Nuk prek asgjë nëse ekziston tashmë një përdorues.
const rng = require('./random');
const COURSES = require('./catalog');
const { sequelize, User, Student, Professor, Department, Semester, Course, Enrollment, WaitingList, Schedule, Announcement } = require('../models');
const { hash } = require('../services/accounts');
const { nextEmail } = require('../services/emails');
const demo = require('./demo');

module.exports = async function seed() {
  if (await User.count()) {
    console.log('Baza ka tashmë përdorues; të dhënat demo nuk u shtuan.');
    return;
  }
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) throw new Error('SEED_PASSWORD (së paku 8 karaktere) mungon te .env');
  const password_hash = await hash(password);
  const r = rng(7);
  const FIRST = ['Arta', 'Blerim', 'Dafina', 'Endrit', 'Fjolla', 'Gent', 'Hana', 'Ilir', 'Jeta', 'Kushtrim', 'Lirie', 'Mentor', 'Nora', 'Petrit', 'Teuta', 'Valon'];
  const LAST = ['Berisha', 'Gashi', 'Hoxha', 'Krasniqi', 'Morina', 'Rexhepi', 'Shala', 'Zeka'];
  const now = new Date();
  // Viti akademik fillon në tetor
  const y = now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1;

  await sequelize.transaction(async (transaction) => {
    const o = { transaction };
    const user = async (firstname, lastname, role, email) => User.create({
      firstname, lastname, role, password_hash, email: email || await nextEmail(firstname, lastname, transaction),
    }, o);
    await user('Admin', 'Demo', 'admin', demo.ADMIN);

    const deps = [];
    for (const [emri_departamentit, shkurtesa] of [['Shkenca Kompjuterike', 'SHK'], ['Inxhinieri Softuerike', 'IS'], ['Biznes', 'BIZ']]) {
      deps.push(await Department.create({ emri_departamentit, shkurtesa }, o));
    }
    const profs = [];
    for (let i = 0; i < 4; i += 1) {
      const u = await user(FIRST[i * 3], LAST[i], 'professor');
      profs.push(await Professor.create({ user_id: u.id, department_id: deps[[0, 1, 0, 2][i]].id, universiteti: demo.UNIVERSITY }, o));
    }
    const winter = await Semester.create({ emertimi: 'Semestri Dimëror', viti_akademik: `${y}-${y + 1}` }, o);
    await Semester.create({ emertimi: 'Semestri Veror', viti_akademik: `${y}-${y + 1}` }, o);

    const courses = [];
    for (const [i, [kodi, emertimi, kredite]] of COURSES.entries()) {
      const professor = kodi.startsWith('BA') ? profs[3] : profs[i % 3];
      // Kapacitete të vogla që demonstrimi i "kursit plot" të jetë i lehtë
      courses.push(await Course.create({ kodi, emertimi, kredite, kapaciteti: i === 0 ? 10 : 25, professor_id: professor.id, semester_id: winter.id, pershkrimi: `Kursi ${emertimi}.` }, o));
    }
    const days = ['E Hënë', 'E Martë', 'E Mërkurë', 'E Enjte', 'E Premte'];
    for (const [i, c] of courses.entries()) {
      const h = 9 + Math.floor(i / 5) * 3;
      await Schedule.create({ course_id: c.id, dita: days[i % 5], ora_fillimit: `${String(h).padStart(2, '0')}:00`, ora_mbarimit: `${String(h + 2).padStart(2, '0')}:00`, salla: `Salla ${101 + (i % 3)}` }, o);
    }
    const students = [];
    for (let i = 0; i < demo.STUDENTS; i += 1) {
      const u = await user(r.pick(FIRST), r.pick(LAST), 'student');
      students.push(await Student.create({ user_id: u.id, numri_studentit: demo.studentNumber(i), programi: ['Shkenca Kompjuterike', 'Inxhinieri Softuerike', 'Administrim Biznesi'][i % 3], viti_studimit: 1 + (i % 3) }, o));
    }
    const start = new Date(y, 9, 1).getTime();
    const span = Math.max(now.getTime() - start, 86400000);
    // Kursi i parë mbushet plot; studenti 11 mbetet në pritje për të
    for (const [i, s] of students.entries()) {
      const chosen = new Set(i < 10 ? [0] : []);
      while (chosen.size < 4) chosen.add(r.int(1, courses.length - 1));
      for (const c of chosen) {
        await Enrollment.create({ student_id: s.id, course_id: courses[c].id, data_regjistrimit: new Date(start + r.next() * span) }, o);
      }
    }
    for (const s of students.slice(10, 13)) await WaitingList.create({ student_id: s.id, course_id: courses[0].id }, o);
    await Announcement.create({ course_id: courses[0].id, titulli: 'Fillimi i ligjëratave', permbajtja: 'Ligjërata e parë mbahet sipas orarit të publikuar.' }, o);
  });
  console.log('U krijuan llogaritë demo; email-at kanë formatin emri.mbiemri@studentix.net.');
  console.log('Fjalëkalimi i tyre është SEED_PASSWORD te backend/.env');
};
