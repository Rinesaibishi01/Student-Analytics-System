// npm run etl -- [skedari.csv]
const fs = require('fs/promises');
const path = require('path');
const { sequelize } = require('../models');
const { runEtl } = require('../services/etl');

(async () => {
  const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'data', 'enrollments_raw.csv'));
  const run = await runEtl(await fs.readFile(file, 'utf8'), path.basename(file));
  console.log(run.toJSON());
  await sequelize.close();
})().catch((err) => { console.error('ETL dështoi:', err.message); process.exit(1); });
