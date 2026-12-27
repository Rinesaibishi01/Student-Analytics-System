// npm run benchmark: mat pyetjen analitike me dhe pa indeks, mbi rreth 200 mijë rreshta,
// në një bazë të veçantë (<DB_NAME>_bench) që fshihet në fund. Rezultati: docs/performanca.md
const fs = require('fs');
const os = require('os');
const path = require('path');
const mysql = require('mysql2/promise');
const { db } = require('../config/env');

const BENCH = `${db.name}_bench`;
process.env.DB_NAME = BENCH;
db.name = BENCH;

const QUERY = `SELECT course_code, COUNT(*) AS n, AVG(grade) AS avg_grade FROM enrollment_facts
 WHERE academic_year = '2025-2026' AND season = 'Veror' GROUP BY course_code`;
const STATS = "SELECT course_code, enrolled, avg_grade FROM course_stats WHERE academic_year = '2025-2026' AND season = 'Veror'";
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

(async () => {
  const root = await mysql.createConnection({ host: db.host, port: db.port, user: db.user, password: db.password });
  await root.query(`DROP DATABASE IF EXISTS \`${BENCH}\``);
  await root.query(`CREATE DATABASE \`${BENCH}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  try {
    const { sequelize } = require('../models');
    const { runEtl } = require('../services/etl');
    await sequelize.sync();
    const csv = require('./generate-data')(32);
    const run = await runEtl(csv, 'benchmark');
    const measure = async (sql, times = 15) => {
      await sequelize.query(sql); // ngrohja e cache-it
      const xs = [];
      for (let i = 0; i < times; i += 1) {
        const t = performance.now();
        await sequelize.query(sql);
        xs.push(performance.now() - t);
      }
      return median(xs);
    };
    const explain = async () => {
      const [[r]] = await sequelize.query(`EXPLAIN ${QUERY}`);
      return `type=${r.type}, key=${r.key ?? '-'}, rows≈${r.rows}`;
    };
    await sequelize.query('ANALYZE TABLE enrollment_facts');
    const withIndex = await measure(QUERY);
    const planWith = await explain();
    await sequelize.query('DROP INDEX ix_facts_year_course ON enrollment_facts');
    await sequelize.query('ANALYZE TABLE enrollment_facts');
    const without = await measure(QUERY);
    const planWithout = await explain();
    const stats = await measure(STATS);
    const [[version]] = await sequelize.query('SELECT VERSION() AS v');
    const f = (n) => n.toFixed(2);
    const md = `# Matja e performancës

Krijuar nga \`npm run benchmark\` më ${new Date().toISOString().slice(0, 10)}.
Mjedisi: ${os.cpus()[0].model.trim()}, ${os.cpus().length} bërthama, Node ${process.version}, ${version.v}.
Të dhënat: ${run.rows_read} rreshta sintetikë, prej tyre ${run.rows_valid} të vlefshëm. Koha është mediana e 15 ekzekutimeve.

| Operacioni | Koha (ms) | Plani |
|---|---:|---|
| Agregim sipas kursit, pa indeks | ${f(without)} | ${planWithout} |
| Agregim sipas kursit, me \`ix_facts_year_course\` | ${f(withIndex)} | ${planWith} |
| I njëjti rezultat nga \`course_stats\` (i parallogaritur) | ${f(stats)} | tabelë e vogël |
| ETL e plotë (${run.rows_read} rreshta) | ${run.duration_ms} | ${Math.round(run.rows_read / (run.duration_ms / 1000))} rreshta/s |

- Indeksi e bën pyetjen **${f(without / withIndex)} herë** më të shpejtë.
- Rezultatet varen nga kompjuteri; ekzekutoje përsëri para mbrojtjes për t'i pasur matjet e tua.
`;
    const file = path.join(__dirname, '..', '..', 'docs', 'performanca.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, md);
    console.log(md);
    await sequelize.close();
  } finally {
    await root.query(`DROP DATABASE IF EXISTS \`${BENCH}\``);
    await root.end();
  }
})().catch((err) => { console.error(err.message); process.exit(1); });
