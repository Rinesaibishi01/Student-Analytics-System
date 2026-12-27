const { sequelize, Course, Student, User, Enrollment, WaitingList, Assessment } = require('../models');
const { HttpError } = require('../middleware/errors');
const events = require('./events');

async function requestCourse(student, courseId) {
  const course = await Course.findByPk(courseId);
  if (!course) throw new HttpError(404, 'Kursi nuk u gjet.');
  const where = { student_id: student.id, course_id: courseId };
  if (await Enrollment.findOne({ where })) throw new HttpError(409, 'Jeni tashmë të regjistruar në këtë kurs.');
  if (await WaitingList.findOne({ where })) throw new HttpError(409, 'Kërkesa juaj është tashmë në pritje.');
  const item = await WaitingList.create(where);
  await events.publish('requested', { ...where, description: `Kërkesë e re për kursin ${course.emertimi}` });
  return item;
}

// Rreshti i kursit bllokohet (SELECT ... FOR UPDATE), që dy miratime në të njëjtën
// kohë të mos e tejkalojnë kapacitetin.
async function approve(waitingId) {
  const result = await sequelize.transaction(async (transaction) => {
    const item = await WaitingList.findByPk(waitingId, { transaction, lock: true });
    if (!item) throw new HttpError(404, 'Kërkesa nuk u gjet.');
    const course = await Course.findByPk(item.course_id, { transaction, lock: transaction.LOCK.UPDATE });
    const taken = await Enrollment.count({ where: { course_id: course.id, statusi: 'active' }, transaction });
    if (taken >= course.kapaciteti) throw new HttpError(409, 'Kursi është plot. Kërkesa mbetet në listën e pritjes.');
    const enrollment = await Enrollment.create({ student_id: item.student_id, course_id: course.id }, { transaction });
    await item.destroy({ transaction });
    return { enrollment, course };
  });
  const student = await Student.findByPk(result.enrollment.student_id, { include: User });
  await events.publish('enrolled', {
    student_id: student.id,
    course_id: result.course.id,
    description: `${student.User.firstname} ${student.User.lastname} u regjistrua në ${result.course.emertimi}`,
  });
  return result.enrollment;
}

async function reject(waitingId) {
  const item = await WaitingList.findByPk(waitingId, { include: Course });
  if (!item) throw new HttpError(404, 'Kërkesa nuk u gjet.');
  await item.destroy();
  await events.publish('rejected', {
    student_id: item.student_id, course_id: item.course_id, description: `Një kërkesë për ${item.Course.emertimi} u refuzua`,
  });
}

async function drop(student, enrollmentId) {
  const row = await Enrollment.findOne({ where: { id: enrollmentId, student_id: student.id }, include: Course });
  if (!row) throw new HttpError(404, 'Regjistrimi nuk u gjet.');
  if (row.statusi === 'completed') throw new HttpError(409, 'Kursi i notuar nuk mund të çregjistrohet.');
  if (await Assessment.count({ where: { enrollment_id: row.id } })) throw new HttpError(409, 'Keni vlerësime në këtë lëndë. Për çregjistrim kontaktoni administratorin.');
  await row.destroy();
  await events.publish('dropped', {
    student_id: student.id, course_id: row.course_id, description: `Një student u çregjistrua nga ${row.Course.emertimi}`,
  });
}

// Vlerësimi shtohet vetëm nga profesori i lëndës dhe vetëm derisa nota përfundimtare të vendoset
async function ownOpenEnrollment(professor, enrollmentId) {
  const row = await Enrollment.findByPk(enrollmentId, { include: [Course, { model: Student, include: User }] });
  if (!row || row.Course.professor_id !== professor.id) throw new HttpError(404, 'Studenti nuk u gjet te lëndët tuaja.');
  if (row.statusi === 'completed') throw new HttpError(409, 'Nota përfundimtare është vendosur; vlerësimet nuk ndryshohen më.');
  return row;
}
async function addAssessment(professor, data) {
  const row = await ownOpenEnrollment(professor, data.enrollment_id);
  const item = await Assessment.create(data);
  await events.publish('graded', {
    student_id: row.student_id, course_id: row.course_id,
    description: `${data.lloji} u vlerësua për ${row.Student.User.firstname} ${row.Student.User.lastname} në ${row.Course.emertimi}`,
  });
  return item;
}
async function removeAssessment(professor, id) {
  const item = await Assessment.findByPk(id);
  if (!item) throw new HttpError(404, 'Vlerësimi nuk u gjet.');
  await ownOpenEnrollment(professor, item.enrollment_id);
  await item.destroy();
}

async function grade(professor, enrollmentId, nota) {
  const row = await Enrollment.findByPk(enrollmentId, { include: Course });
  // E njëjta përgjigje edhe kur kursi është i dikujt tjetër
  if (!row || row.Course.professor_id !== professor.id) throw new HttpError(404, 'Regjistrimi nuk u gjet te kurset tuaja.');
  await row.update({ nota, statusi: 'completed' });
  await events.publish('graded', {
    student_id: row.student_id, course_id: row.course_id, description: `U vendos nota përfundimtare në ${row.Course.emertimi}`,
  });
  return row;
}

module.exports = { requestCourse, approve, reject, drop, grade, addAssessment, removeAssessment };
