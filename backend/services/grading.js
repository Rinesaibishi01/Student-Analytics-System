// Rregullat e notimit, në një vend të vetëm
const { select, num } = require('./analytics');

const WEIGHTS = { Kuiz: 0.2, Detyrë: 0.2, Projekt: 0.2, Provim: 0.4 };
const RISK_LIMIT = 50; // nën 50 pikë studenti nuk kalon

// 90-100 -> 10, 80-89 -> 9, 70-79 -> 8, 60-69 -> 7, 50-59 -> 6, nën 50 -> 5
const toGrade = (points) => (points < RISK_LIMIT ? 5 : Math.min(10, Math.floor(points / 10) + 1));

// Mesatarja e ponderuar. Kur mungon një lloj, peshat e tjera zgjerohen që shuma të jetë 100%.
function summarize(items) {
  if (!items.length) return { vleresime: 0, mesatarja: null, nota_sugjeruar: null };
  const byType = {};
  for (const i of items) (byType[i.lloji] ||= []).push(Number(i.pike));
  let total = 0;
  let weight = 0;
  for (const [type, points] of Object.entries(byType)) {
    total += WEIGHTS[type] * (points.reduce((a, b) => a + b, 0) / points.length);
    weight += WEIGHTS[type];
  }
  const mesatarja = Math.round((total / weight) * 100) / 100;
  return { vleresime: items.length, mesatarja, nota_sugjeruar: toGrade(mesatarja) };
}

const FROM = `
  FROM enrollments e JOIN students s ON s.id = e.student_id JOIN users u ON u.id = s.user_id
  JOIN courses c ON c.id = e.course_id
  LEFT JOIN professors p ON p.id = c.professor_id LEFT JOIN users pu ON pu.id = p.user_id`;
const SCOPES = { all: '1 = 1', professor: 'c.professor_id = :id', student: 'e.student_id = :id' };

// Regjistrimet me mesataren e pikëve; scope kufizon çfarë sheh secili rol
async function enrollments(scope, id = null) {
  const rows = await select(`
    SELECT e.id, e.student_id, e.course_id, u.firstname, u.lastname, s.numri_studentit, c.kodi, c.emertimi, c.kredite,
           e.data_regjistrimit, e.statusi, e.nota, CONCAT(pu.firstname, ' ', pu.lastname) AS profesori
    ${FROM} WHERE ${SCOPES[scope]} ORDER BY c.emertimi, u.lastname, u.firstname`, { id });
  const items = await select(`SELECT a.enrollment_id, a.lloji, a.pike FROM assessments a JOIN enrollments e ON e.id = a.enrollment_id
    JOIN courses c ON c.id = e.course_id WHERE ${SCOPES[scope]}`, { id });
  const groups = new Map();
  for (const i of items) groups.set(i.enrollment_id, [...(groups.get(i.enrollment_id) || []), i]);
  return rows.map((r) => ({ ...r, ...summarize(groups.get(r.id) || []) }));
}

async function assessments(scope, id = null) {
  const rows = await select(`
    SELECT a.id, a.enrollment_id, a.lloji, a.pike, a.komenti, DATE_FORMAT(a.data, '%Y-%m-%d') AS data,
           u.firstname, u.lastname, s.numri_studentit, c.kodi, c.emertimi, e.statusi, CONCAT(pu.firstname, ' ', pu.lastname) AS profesori
    ${FROM} JOIN assessments a ON a.enrollment_id = e.id WHERE ${SCOPES[scope]} ORDER BY a.data DESC, a.id DESC`, { id });
  return rows.map((r) => ({ ...r, pike: num(r.pike), nota: toGrade(num(r.pike)) }));
}

// Analiza e notave: mesatarja, shpërndarja, lëndët dhe studentët në rrezik
function analyse(rows) {
  const scored = rows.filter((r) => r.mesatarja !== null);
  const avg = (xs) => (xs.length ? Math.round((xs.reduce((a, r) => a + r.mesatarja, 0) / xs.length) * 100) / 100 : null);
  const courses = new Map();
  for (const r of scored) courses.set(r.course_id, [...(courses.get(r.course_id) || []), r]);
  return {
    vleresime: rows.reduce((a, r) => a + r.vleresime, 0),
    mesatarja: avg(scored),
    kalueshmeria: scored.length ? scored.filter((r) => r.mesatarja >= RISK_LIMIT).length / scored.length : null,
    shperndarja: [10, 9, 8, 7, 6, 5].map((nota) => ({ nota, total: scored.filter((r) => r.nota_sugjeruar === nota).length })),
    lendet: [...courses].map(([id, xs]) => ({ id, emertimi: xs[0].emertimi, studente: xs.length, mesatarja: avg(xs) })).sort((a, b) => b.mesatarja - a.mesatarja),
    ne_rrezik: scored.filter((r) => r.statusi === 'active' && r.mesatarja < RISK_LIMIT).sort((a, b) => a.mesatarja - b.mesatarja),
  };
}

module.exports = { WEIGHTS, toGrade, summarize, enrollments, assessments, analyse };
