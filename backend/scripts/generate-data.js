// Krijon të dhëna SINTETIKE historike (10 semestra) me gabime të qëllimshme për të testuar ETL-në.
// Përdorimi: node scripts/generate-data.js [skedari] [shumëzuesi]
const fs = require('fs');
const path = require('path');
const rng = require('./random');
const COURSES = require('./catalog');

const PROGRAMS = ['Shkenca Kompjuterike', 'Inxhinieri Softuerike', 'Administrim Biznesi'];
const HEADER = 'student_no,program,study_year,course_code,course_name,credits,capacity,academic_year,season,enrolled_at,grade';

function generate(scale = 1, seed = 2026) {
  const r = rng(seed);
  const lines = [];
  const students = Array.from({ length: 700 * scale }, (_, i) => ({
    no: `ST${100000 + i}`, program: r.pick(PROGRAMS), start: r.int(-4, 9), ability: r.normal(),
  }));
  const taken = new Set();
  for (let t = 0; t < 10; t += 1) {
    const year = 2021 + Math.floor(t / 2);
    const winter = t % 2 === 0;
    const enrolledNow = students.filter((s) => t >= s.start && t < s.start + 6);
    for (const [code, name, credits, capacity, popularity, trend, difficulty] of COURSES) {
      const season = winter ? 1.06 : 0.94;
      const target = Math.max(5, Math.round(((popularity + trend * t) * season + r.normal() * 3) * scale));
      // Studentët e biznesit zgjedhin më shpesh kurset BA, të tjerët kurset teknike
      const pool = enrolledNow.filter((s) => !taken.has(`${s.no}|${code}`))
        .map((s) => [r.next() * ((s.program === 'Administrim Biznesi') === code.startsWith('BA') ? 0.45 : 1), s])
        .sort((a, b) => a[0] - b[0]).slice(0, target);
      for (const [, s] of pool) {
        taken.add(`${s.no}|${code}`);
        const studyYear = Math.min(3, Math.floor((t - s.start) / 2) + 1);
        const raw = 7.4 + s.ability * 1.1 - difficulty * 0.8 + (studyYear - 2) * 0.2 + r.normal() * 0.9;
        const grade = Math.min(10, Math.max(5, Math.round(raw)));
        const day = String(r.int(1, 25)).padStart(2, '0');
        const [y, m] = winter ? [year, '10'] : [year + 1, '02'];
        lines.push([s.no, s.program, studyYear, code, name, credits, capacity, `${year}-${year + 1}`, winter ? 'Dimëror' : 'Veror', `${y}-${m}-${day}`, grade]);
      }
    }
  }
  // Gabimet: formate të ndryshme që ETL-ja i rregullon, vlera që i refuzon dhe dublikatë
  const out = [];
  for (const row of lines) {
    const v = [...row];
    const p = r.next();
    if (p < 0.04) { const [y, m, d] = v[9].split('-'); v[9] = `${d}.${m}.${y}`; }
    else if (p < 0.07) v[1] = { 'Shkenca Kompjuterike': 'CS', 'Inxhinieri Softuerike': ' inxh. softuerike', 'Administrim Biznesi': 'BIZNES' }[v[1]];
    else if (p < 0.09) v[3] = ` ${v[3].toLowerCase()} `;
    else if (p < 0.1) v[10] = 11;
    else if (p < 0.108) v[0] = '';
    else if (p < 0.114) v[9] = '31.02.2024';
    else if (p < 0.118) v[2] = 0;
    out.push(v.join(','));
    if (p > 0.98) out.push(row.join(','));
  }
  return `${HEADER}\n${out.join('\n')}\n`;
}

if (require.main === module) {
  const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'data', 'enrollments_raw.csv'));
  const csv = generate(Number(process.argv[3] || 1));
  fs.writeFileSync(file, csv);
  console.log(`${csv.split('\n').length - 2} rreshta -> ${file}`);
}
module.exports = generate;
