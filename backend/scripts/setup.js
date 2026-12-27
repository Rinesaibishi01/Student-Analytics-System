// npm run setup: krijon .env (nëse mungon), bazën, tabelat dhe të dhënat demo. Mund të përsëritet pa rrezik.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2/promise');

const envFile = path.join(__dirname, '..', '.env');
if (!process.env.JWT_SECRET && !fs.existsSync(envFile)) {
  const text = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8')
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('base64url')}`)
    .replace(/^SEED_PASSWORD=.*$/m, `SEED_PASSWORD=${crypto.randomBytes(9).toString('base64url')}`);
  fs.writeFileSync(envFile, text);
  console.log('U krijua backend/.env me sekrete të rastësishme.');
}

async function main() {
  const { db } = require('../config/env');
  if (!/^\w+$/.test(db.name)) throw new Error('DB_NAME lejon vetëm shkronja, numra dhe _');
  const connection = await mysql.createConnection({ host: db.host, port: db.port, user: db.user, password: db.password });
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.end();

  const { sequelize } = require('../models');
  await sequelize.sync();
  const seed = require('./seed');
  await seed();
  await require('./migrate-emails')();
  const added = await require('./seed-grades')();
  const fsp = require('fs/promises');
  const { runEtl } = require('../services/etl');
  const { EtlRun } = require('../models');
  if (!added && await EtlRun.count()) {
    console.log('Gjithçka është gati; të dhënat ekzistuese nuk u prekën.');
    await sequelize.close();
    return;
  }
  const run = await runEtl(await fsp.readFile(path.join(__dirname, '..', 'data', 'enrollments_raw.csv'), 'utf8'), 'enrollments_raw.csv');
  console.log(`ETL: ${run.rows_read} të lexuara, ${run.rows_valid} të vlefshme, ${run.rows_rejected} të refuzuara, ${run.rows_duplicate} dublikatë, ${run.rows_from_db} nga platforma (${run.duration_ms} ms).`);
  await sequelize.close();
}

main().catch((err) => {
  console.error('Setup dështoi:', err.code === 'ECONNREFUSED' ? 'MySQL nuk është i ndezur (ndize nga XAMPP).' : err.message);
  process.exit(1);
});
