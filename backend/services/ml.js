// Dy modele të thjeshta, të shkruara pa librari që çdo hap të shpjegohet:
//  1) regresion linear  -> parashikon kërkesën për çdo kurs në semestrin tjetër
//  2) regresion logjistik -> klasifikon regjistrimet me rrezik mosplotësimi (nota 5)
const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

// Standardizimi llogaritet vetëm nga të dhënat e trajnimit
function fitScaler(X) {
  const mu = X[0].map((_, j) => mean(X.map((r) => r[j])));
  const sd = X[0].map((_, j) => Math.sqrt(mean(X.map((r) => (r[j] - mu[j]) ** 2))) || 1);
  return (row) => [1, ...row.map((v, j) => (v - mu[j]) / sd[j])];
}

// Zgjidh (XᵀX + λI)w = Xᵀy me eliminimin e Gauss-it
function fitLinear(X, y, lambda = 1) {
  const n = X[0].length;
  const A = Array.from({ length: n }, (_, i) => [
    ...Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lambda : 0)),
    X.reduce((s, r, k) => s + r[i] * y[k], 0),
  ]);
  for (let c = 0; c < n; c += 1) {
    let p = c;
    for (let r = c + 1; r < n; r += 1) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r += 1) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k <= n; k += 1) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((r, i) => r[n] / r[i]);
}

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// Gradient descent me peshë më të madhe për klasën e rrallë
function fitLogistic(X, y, { epochs = 300, rate = 0.5, lambda = 0.001 } = {}) {
  const n = X[0].length;
  const w = new Array(n).fill(0);
  const positives = y.filter(Boolean).length;
  const wPos = y.length / (2 * Math.max(positives, 1));
  const wNeg = y.length / (2 * Math.max(y.length - positives, 1));
  for (let e = 0; e < epochs; e += 1) {
    const g = new Array(n).fill(0);
    for (let i = 0; i < X.length; i += 1) {
      const err = (sigmoid(dot(w, X[i])) - y[i]) * (y[i] ? wPos : wNeg);
      for (let j = 0; j < n; j += 1) g[j] += err * X[i][j];
    }
    for (let j = 0; j < n; j += 1) w[j] -= rate * (g[j] / X.length + (j ? lambda * w[j] : 0));
  }
  return w;
}

const termIndex = (year, season) => Number(year.slice(0, 4)) * 2 + (season === 'Veror' ? 1 : 0);
const termLabel = (t) => {
  const y = Math.floor(t / 2);
  return `${t % 2 ? 'Veror' : 'Dimëror'} ${y}-${y + 1}`;
};

// ---------- 1. Parashikimi i kërkesës ----------
const demandFeatures = (series, t) => [series.get(t - 1), series.get(t - 2), (series.get(t - 1) + series.get(t - 2)) / 2 - (series.get(t - 3) + series.get(t - 4)) / 2, t % 2];
const hasHistory = (s, t) => [1, 2, 3, 4].every((k) => s.has(t - k));
const mae = (pairs) => mean(pairs.map(([a, b]) => Math.abs(a - b)));

function forecastDemand(stats) {
  const courses = new Map();
  for (const r of stats) {
    if (!courses.has(r.course_code)) courses.set(r.course_code, { name: r.course_name, capacity: r.capacity, lastTerm: -1, series: new Map() });
    const c = courses.get(r.course_code);
    const t = termIndex(r.academic_year, r.season);
    c.series.set(t, Number(r.enrolled));
    if (t > c.lastTerm) Object.assign(c, { lastTerm: t, capacity: r.capacity, name: r.course_name });
  }
  if (!courses.size) return null;
  const last = Math.max(...[...courses.values()].map((c) => c.lastTerm));
  const samples = [];
  for (const c of courses.values()) {
    for (const [t, y] of c.series) if (hasHistory(c.series, t)) samples.push({ t, y, x: demandFeatures(c.series, t), naive: c.series.get(t - 2) });
  }
  const train = samples.filter((s) => s.t < last);
  const test = samples.filter((s) => s.t === last);
  if (train.length < 10 || !test.length) return null;

  const fit = (set) => {
    const scale = fitScaler(set.map((s) => s.x));
    const w = fitLinear(set.map((s) => scale(s.x)), set.map((s) => s.y));
    return (x) => Math.max(0, dot(w, scale(x)));
  };
  // Vlerësimi: semestri i fundit nuk shihet gjatë trajnimit
  const evalModel = fit(train);
  const metrics = {
    test_term: termLabel(last),
    train_samples: train.length,
    test_samples: test.length,
    mae_model: mae(test.map((s) => [evalModel(s.x), s.y])),
    mae_baseline: mae(test.map((s) => [s.naive, s.y])),
  };
  // Parashikimi final përdor gjithë historikun
  const finalModel = fit(samples);
  const next = last + 1;
  const items = [...courses].filter(([, c]) => hasHistory(c.series, next)).map(([code, c]) => {
    const predicted = Math.round(finalModel(demandFeatures(c.series, next)));
    return { course_code: code, course_name: c.name, last_enrolled: c.series.get(last), predicted, capacity: c.capacity, over_capacity: predicted > c.capacity };
  }).sort((a, b) => b.predicted / b.capacity - a.predicted / a.capacity);
  return { next_term: termLabel(next), metrics, items };
}

// ---------- 2. Klasifikimi i rrezikut ----------
const RISK_FEATURES = ['Nota mesatare e mëparshme', 'Dështime të mëparshme', 'Viti i studimit', 'Kredite', 'Kalueshmëria e kursit më parë'];

// Veçoritë llogariten vetëm nga semestrat e mëparshëm, që modeli të mos shohë të ardhmen.
function riskSamples(facts) {
  const sorted = facts.map((f) => ({ ...f, t: termIndex(f.academic_year, f.season) })).sort((a, b) => a.t - b.t);
  const students = new Map();
  const courses = new Map();
  const out = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j < sorted.length && sorted[j].t === sorted[i].t) j += 1;
    const term = sorted.slice(i, j);
    for (const f of term) {
      const s = students.get(f.student_no);
      const c = courses.get(f.course_code);
      if (s && c) {
        out.push({ ...f, x: [s.sum / s.n, s.fails, Number(f.study_year), Number(f.credits), c.passed / c.n], y: f.grade === null ? null : Number(f.grade === 5) });
      }
    }
    for (const f of term) {
      if (f.grade === null) continue;
      const s = students.get(f.student_no) || { sum: 0, n: 0, fails: 0 };
      students.set(f.student_no, { sum: s.sum + f.grade, n: s.n + 1, fails: s.fails + (f.grade === 5) });
      const c = courses.get(f.course_code) || { n: 0, passed: 0 };
      courses.set(f.course_code, { n: c.n + 1, passed: c.passed + (f.grade >= 6) });
    }
    i = j;
  }
  return out;
}

function classificationMetrics(actual, probability, threshold = 0.5) {
  let tp = 0; let fp = 0; let fn = 0; let tn = 0;
  actual.forEach((y, i) => {
    const p = probability[i] >= threshold;
    if (p && y) tp += 1; else if (p) fp += 1; else if (y) fn += 1; else tn += 1;
  });
  // AUC sipas renditjes: gjasa që një rast pozitiv të renditet mbi një negativ
  const order = probability.map((p, i) => [p, actual[i]]).sort((a, b) => a[0] - b[0]);
  let rankSum = 0;
  for (let i = 0; i < order.length;) {
    let j = i;
    while (j < order.length && order[j][0] === order[i][0]) j += 1;
    const rank = (i + 1 + j) / 2;
    for (let k = i; k < j; k += 1) if (order[k][1]) rankSum += rank;
    i = j;
  }
  const pos = tp + fn; const neg = fp + tn;
  return {
    tp, fp, fn, tn,
    accuracy: (tp + tn) / actual.length,
    precision: tp + fp ? tp / (tp + fp) : 0,
    recall: pos ? tp / pos : 0,
    auc: pos && neg ? (rankSum - (pos * (pos + 1)) / 2) / (pos * neg) : null,
  };
}

function classifyRisk(facts) {
  const samples = riskSamples(facts);
  const labelled = samples.filter((s) => s.y !== null);
  if (labelled.length < 100) return null;
  const last = Math.max(...labelled.map((s) => s.t));
  const train = labelled.filter((s) => s.t < last);
  const test = labelled.filter((s) => s.t === last);
  if (train.length < 50 || !train.some((s) => s.y) || !test.length) return null;
  const scale = fitScaler(train.map((s) => s.x));
  const w = fitLogistic(train.map((s) => scale(s.x)), train.map((s) => s.y));
  const score = (s) => sigmoid(dot(w, scale(s.x)));
  const actual = test.map((s) => s.y);
  const metrics = {
    test_term: termLabel(last), train_samples: train.length, test_samples: test.length,
    // Modeli bazë: thotë gjithmonë "kalon"
    accuracy_baseline: 1 - mean(actual),
    ...classificationMetrics(actual, test.map(score)),
  };
  // Rasti me rrezikun më të lartë në semestrin e testit, me rezultatin real përkrah
  const items = test.map((s) => ({ student_no: s.student_no, course_name: s.course_name, risk: score(s), grade: s.grade }))
    .sort((a, b) => b.risk - a.risk).slice(0, 10);
  return { metrics, weights: RISK_FEATURES.map((name, i) => ({ name, weight: w[i + 1] })), items };
}

// ---------- 3. Data mining: kurse që merren bashkë ----------
const associationSql = `
  WITH pairs AS (SELECT DISTINCT student_no, course_code, course_name FROM enrollment_facts),
       totals AS (SELECT COUNT(DISTINCT student_no) AS n FROM pairs),
       freq AS (SELECT course_code, MAX(course_name) AS name, COUNT(*) AS cnt FROM pairs GROUP BY course_code)
  SELECT fa.name AS course_a, fb.name AS course_b, COUNT(*) AS together,
         COUNT(*) / MAX(t.n) AS support, COUNT(*) / MAX(fa.cnt) AS confidence,
         COUNT(*) * MAX(t.n) / (MAX(fa.cnt) * MAX(fb.cnt)) AS lift
  FROM pairs a
  JOIN pairs b ON a.student_no = b.student_no AND a.course_code <> b.course_code
  JOIN freq fa ON fa.course_code = a.course_code
  JOIN freq fb ON fb.course_code = b.course_code
  CROSS JOIN totals t
  GROUP BY a.course_code, b.course_code, fa.name, fb.name
  HAVING support >= 0.05
  ORDER BY lift DESC, confidence DESC
  LIMIT 10`;

// Një semestër ku ka ende lëndë pa përfunduar nuk hyn në modele: numrat e tij nuk janë finalë
const FINISHED = 'WHERE (academic_year, season) NOT IN (SELECT academic_year, season FROM course_stats WHERE active_count > 0)';

async function forecast() {
  const stats = await sequelize.query(`SELECT * FROM course_stats ${FINISHED}`, { type: QueryTypes.SELECT });
  return forecastDemand(stats);
}
async function risk() {
  const facts = await sequelize.query(`SELECT student_no, course_code, course_name, study_year, credits, academic_year, season, grade FROM enrollment_facts ${FINISHED}`, { type: QueryTypes.SELECT });
  return classifyRisk(facts);
}
async function associations() {
  const rows = await sequelize.query(associationSql, { type: QueryTypes.SELECT });
  return rows.map((r) => ({ ...r, together: Number(r.together), support: Number(r.support), confidence: Number(r.confidence), lift: Number(r.lift) }));
}

module.exports = { forecast, risk, associations, forecastDemand, classifyRisk, classificationMetrics, fitLinear, fitLogistic, riskSamples, termLabel, termIndex };
