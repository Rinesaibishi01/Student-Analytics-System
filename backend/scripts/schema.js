// npm run schema: nxjerr strukturën aktuale të bazës te database/schema.sql
const fs = require('fs');
const path = require('path');
const { sequelize } = require('../models');

const ORDER = ['users', 'departments', 'semesters', 'students', 'professors', 'courses', 'enrollments', 'assessments', 'waiting_lists',
  'schedules', 'announcements', 'enrollment_events', 'enrollment_facts', 'course_stats', 'etl_runs', 'etl_rejects'];

(async () => {
  await sequelize.sync();
  const parts = ['-- Krijuar me "npm run schema". Tabelat krijohen automatikisht nga "npm run setup".', ''];
  for (const table of ORDER) {
    const [[row]] = await sequelize.query(`SHOW CREATE TABLE \`${table}\``);
    parts.push(`${row['Create Table'].replace(/ AUTO_INCREMENT=\d+/, '')};`, '');
  }
  const file = path.join(__dirname, '..', '..', 'database', 'schema.sql');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, parts.join('\n'));
  console.log(file);
  await sequelize.close();
})();
