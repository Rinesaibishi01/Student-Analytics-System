// ETL: Extract (CSV + baza operative) -> Transform (pastrim, validim, dublikatë) -> Load (fakte + tregues)
const { parse } = require('csv-parse/sync');
const { QueryTypes } = require('sequelize');
const { sequelize, EnrollmentFact, EtlRun, EtlReject } = require('../models');
const { HttpError } = require('../middleware/errors');

const COLUMNS = ['student_no', 'program', 'study_year', 'course_code', 'course_name', 'credits',
  'capacity', 'academic_year', 'season', 'enrolled_at', 'grade'];
const CHUNK = 1000;

const PROGRAMS = {
  'shkenca kompjuterike': 'Shkenca Kompjuterike',
  'sh. kompjuterike': 'Shkenca Kompjuterike',
  cs: 'Shkenca Kompjuterike',
  'inxhinieri softuerike': 'Inxhinieri Softuerike',
  'inxh. softuerike': 'Inxhinieri Softuerike',
  'administrim biznesi': 'Administrim Biznesi',
  biznes: 'Administrim Biznesi',
};

const squash = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');

// Pranon 2025-10-03, 03.10.2025 dhe 03/10/2025; refuzon data që nuk ekzistojnë (p.sh. 31.02)
function parseDate(value) {
  const v = squash(value);
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let parts = m && [m[1], m[2], m[3]];
  if (!parts) {
    m = v.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
    parts = m && [m[3], m[2], m[1]];
  }
  if (!parts) return null;
  const iso = parts.join('-');
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

function parseSeason(value) {
  const v = squash(value).toLowerCase();
  if (v.includes('dim')) return 'Dimëror';
  if (v.includes('ver')) return 'Veror';
  return null;
}

const intIn = (value, min, max) => {
  const v = squash(value);
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
};

// Kthen { row } kur rreshti është i vlefshëm, përndryshe { reason }
function cleanRow(raw) {
  const student_no = squash(raw.student_no).toUpperCase();
  if (!/^ST\d{4,}$/.test(student_no) || student_no.length > 20) return { reason: 'Numri i studentit mungon ose është i pavlefshëm' };
  const course_code = squash(raw.course_code).toUpperCase();
  if (!course_code || course_code.length > 20) return { reason: 'Kodi i kursit mungon ose është i pavlefshëm' };
  const course_name = squash(raw.course_name);
  if (!course_name || course_name.length > 120) return { reason: 'Emri i kursit mungon ose është i pavlefshëm' };
  const program = PROGRAMS[squash(raw.program).toLowerCase()];
  if (!program) return { reason: 'Program i panjohur' };
  const study_year = intIn(raw.study_year, 1, 6);
  if (study_year === null) return { reason: 'Viti i studimit jashtë kufijve 1-6' };
  const credits = intIn(raw.credits, 1, 30);
  if (credits === null) return { reason: 'Kredite të pavlefshme' };
  const capacity = intIn(raw.capacity, 1, 1000);
  if (capacity === null) return { reason: 'Kapacitet i pavlefshëm' };
  const academic_year = squash(raw.academic_year);
  const y = academic_year.match(/^(\d{4})-(\d{4})$/);
  if (!y || Number(y[2]) !== Number(y[1]) + 1) return { reason: 'Vit akademik i pavlefshëm' };
  const season = parseSeason(raw.season);
  if (!season) return { reason: 'Semestër i panjohur' };
  const enrolled_at = parseDate(raw.enrolled_at);
  if (!enrolled_at) return { reason: 'Datë e pavlefshme' };
  // Nota bosh = kursi ende pa përfunduar
  const hasGrade = squash(raw.grade) !== '';
  const grade = hasGrade ? intIn(raw.grade, 5, 10) : null;
  if (hasGrade && grade === null) return { reason: 'Nota jashtë kufijve 5-10' };
  return {
    row: {
      source: 'csv', student_no, program, study_year, course_code, course_name, credits, capacity,
      academic_year, season, enrolled_at, grade, status: grade === null ? 'active' : 'completed',
    },
  };
}

function transform(csvText) {
  let records;
  try {
    records = parse(csvText, { columns: (h) => h.map((c) => squash(c).toLowerCase()), bom: true, skip_empty_lines: true, relax_column_count: true, info: true });
  } catch {
    throw new HttpError(400, 'Skedari nuk është CSV i vlefshëm.');
  }
  if (!records.length) throw new HttpError(400, 'Skedari nuk ka asnjë rresht me të dhëna.');
  const missing = COLUMNS.filter((c) => !(c in records[0].record));
  if (missing.length) throw new HttpError(400, `Mungojnë kolonat: ${missing.join(', ')}`);

  const rejects = [];
  const unique = new Map();
  let duplicates = 0;
  for (const { record, info } of records) {
    const { row, reason } = cleanRow(record);
    if (reason) {
      rejects.push({ line_no: info.lines, reason });
      continue;
    }
    const key = [row.student_no, row.course_code, row.academic_year, row.season].join('|');
    if (unique.has(key)) duplicates += 1; // mbahet rreshti i parë
    else unique.set(key, row);
  }
  return { read: records.length, rows: [...unique.values()], rejects, duplicates };
}

// Burimi i dytë: regjistrimet e platformës, vetëm për kurset me semestër
async function extractOperational(transaction) {
  const rows = await sequelize.query(`
    SELECT s.numri_studentit AS student_no, s.programi AS program, s.viti_studimit AS study_year,
           c.kodi AS course_code, c.emertimi AS course_name, c.kredite AS credits, c.kapaciteti AS capacity,
           sem.viti_akademik AS academic_year, sem.emertimi AS season,
           DATE_FORMAT(e.data_regjistrimit, '%Y-%m-%d') AS enrolled_at, e.nota AS grade, e.statusi AS status
    FROM enrollments e
    JOIN students s ON s.id = e.student_id
    JOIN courses c ON c.id = e.course_id
    JOIN semesters sem ON sem.id = c.semester_id`, { type: QueryTypes.SELECT, transaction });
  return rows.map((r) => ({ ...r, season: parseSeason(r.season), source: 'db' })).filter((r) => r.season);
}

const FACT_FIELDS = ['source', 'program', 'study_year', 'course_name', 'credits', 'capacity', 'enrolled_at', 'grade', 'status'];

async function loadFacts(rows, transaction) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    // Upsert: ekzekutimi i dytë i të njëjtit skedar nuk krijon dublikatë
    await EnrollmentFact.bulkCreate(rows.slice(i, i + CHUNK), { updateOnDuplicate: FACT_FIELDS, transaction });
  }
}

async function rebuildStats(transaction) {
  await sequelize.query('DELETE FROM course_stats', { transaction });
  await sequelize.query(`
    INSERT INTO course_stats (course_code, academic_year, season, course_name, capacity, enrolled,
                              active_count, avg_grade, pass_rate, fill_rate)
    SELECT course_code, academic_year, season, MAX(course_name), MAX(capacity), COUNT(*),
           SUM(status = 'active'), AVG(grade), AVG(CASE WHEN grade IS NULL THEN NULL ELSE grade >= 6 END),
           COUNT(*) / MAX(capacity)
    FROM enrollment_facts
    GROUP BY course_code, academic_year, season`, { transaction });
}

let running = false;

async function runEtl(csvText, sourceName) {
  if (running) throw new HttpError(409, 'Një proces ETL është duke u ekzekutuar.');
  running = true;
  try {
    const started_at = new Date();
    const t0 = performance.now();
    const result = csvText === null ? { read: 0, rows: [], rejects: [], duplicates: 0 } : transform(csvText);
    // Gjithçka në një transaksion: nëse dështon një hap, analitika e vjetër mbetet e paprekur
    const run = await sequelize.transaction(async (transaction) => {
      await loadFacts(result.rows, transaction);
      const operational = await extractOperational(transaction);
      await EnrollmentFact.destroy({ where: { source: 'db' }, transaction });
      await loadFacts(operational, transaction);
      await rebuildStats(transaction);
      const saved = await EtlRun.create({
        started_at, source_name: sourceName.slice(0, 120), rows_read: result.read, rows_valid: result.rows.length,
        rows_rejected: result.rejects.length, rows_duplicate: result.duplicates, rows_from_db: operational.length,
        duration_ms: Math.round(performance.now() - t0),
      }, { transaction });
      const rejects = result.rejects.map((r) => ({ ...r, run_id: saved.id }));
      for (let i = 0; i < rejects.length; i += CHUNK) await EtlReject.bulkCreate(rejects.slice(i, i + CHUNK), { transaction });
      return saved;
    });
    return run;
  } finally {
    running = false;
  }
}

module.exports = { runEtl, transform, cleanRow, parseDate, parseSeason, rebuildStats, COLUMNS };
