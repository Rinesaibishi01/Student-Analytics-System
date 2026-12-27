// Vlerësime demo SINTETIKE. Shtohen vetëm kur tabela është bosh dhe vetëm për studentët demo.
const { Op } = require('sequelize');
const rng = require('./random');
const { sequelize, Assessment, Enrollment, Student, Course } = require('../models');
const { summarize } = require('../services/grading');
const { studentNumbers } = require('./demo');

module.exports = async function seedGrades() {
  if (await Assessment.count()) return false;
  const rows = await Enrollment.findAll({
    where: { statusi: 'active' }, order: [['id', 'ASC']],
    include: [Course, { model: Student, required: true, where: { numri_studentit: { [Op.in]: studentNumbers } } }],
  });
  if (!rows.length) return false;
  const r = rng(11);
  const ability = new Map();
  const today = new Date();
  const plan = [['Kuiz', 60], ['Detyrë', 45], ['Projekt', 28], ['Kuiz', 18], ['Provim', 6]];
  await sequelize.transaction(async (transaction) => {
    for (const e of rows) {
      if (!ability.has(e.student_id)) ability.set(e.student_id, 72 + r.normal() * 13);
      const items = [];
      // Bazat e të Dhënave është lënda e përfunduar; të tjerat janë në vazhdim
      const finished = e.Course.kodi === 'CS201';
      const count = finished ? 5 : r.int(2, 5);
      for (const [lloji, daysAgo] of plan.slice(0, count)) {
        const pike = Math.round(Math.min(100, Math.max(12, ability.get(e.student_id) + r.normal() * 9)));
        const data = new Date(today.getTime() - daysAgo * 86400000).toISOString().slice(0, 10);
        items.push({ enrollment_id: e.id, lloji, pike, data });
      }
      await Assessment.bulkCreate(items, { transaction });
      if (finished) await e.update({ statusi: 'completed', nota: summarize(items).nota_sugjeruar }, { transaction });
    }
  });
  console.log(`U shtuan vlerësimet demo për ${rows.length} regjistrime.`);
  return true;
};
