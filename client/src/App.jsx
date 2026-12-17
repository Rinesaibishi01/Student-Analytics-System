import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:3000/api';

async function api(path, options = {}) {
  const response = await fetch(API_URL + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'Kërkesa nuk u krye.');
  return result;
}

function friendlyError(error) {
  if (error instanceof TypeError || error.message === 'Failed to fetch') {
    return 'Nuk po lidhemi me serverin. Kontrollo nëse Node dhe MySQL janë të ndezur, pastaj provo përsëri.';
  }
  return error.message || 'Ndodhi një problem. Provo përsëri.';
}

function parseGradeCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); if (row.some((value) => value.trim())) rows.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const headers = (rows.shift() || []).map((value) => value.replace(/^\uFEFF/, '').trim().toLowerCase());
  const indexes = ['student_email', 'course_code', 'grade'].map((name) => headers.indexOf(name));
  if (indexes.some((index) => index < 0)) throw new Error('CSV duhet t’i ketë kolonat: student_email, course_code, grade.');
  return rows.map((values) => ({ student_email: values[indexes[0]]?.trim() || '', course_code: values[indexes[1]]?.trim() || '', grade: values[indexes[2]]?.trim() || '' }));
}

function App() {
  const [page, setPage] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [grades, setGrades] = useState([]);
  const [summary, setSummary] = useState({ totalStudents: 0, totalCourses: 0, totalGrades: 0, averageGrade: 0, passRate: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [formPage, setFormPage] = useState('');
  const [draft, setDraft] = useState({});
  const [forecasts, setForecasts] = useState([]);
  const [gradeStudentFilter, setGradeStudentFilter] = useState('');
  const [gradeCourseFilter, setGradeCourseFilter] = useState('');
  const [importing, setImporting] = useState(false);

  async function refreshData() {
    setLoading(true);
    setError('');
    try {
      const values = await Promise.all([
        api('/students'), api('/courses'), api('/grades'), api('/analytics/summary'), api('/analytics/forecast'),
      ]);
      setStudents(values[0]);
      setCourses(values[1]);
      setGrades(values[2]);
      setSummary(values[3]);
      setForecasts(values[4].forecasts || []);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refreshData(); }, []);

  const visibleStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return students;
    return students.filter((s) => (s.first_name + ' ' + s.last_name + ' ' + s.email).toLowerCase().includes(term));
  }, [students, search]);

  function openForm(type, item = null) {
    setNotice('');
    setError('');
    setFormPage(type);
    if (type === 'students') {
      setDraft(item ? { _id: item.student_id, first_name: item.first_name, last_name: item.last_name, email: item.email } : { first_name: '', last_name: '', email: '' });
    } else if (type === 'courses') {
      setDraft(item ? { _id: item.course_id, course_name: item.course_name, course_code: item.course_code } : { course_name: '', course_code: '' });
    } else {
      setDraft(item ? { _id: item.grade_id, student_id: String(item.student_id), course_id: String(item.course_id), grade: String(item.grade) } : { student_id: '', course_id: '', grade: '' });
    }
  }

  async function saveRecord(event) {
    event.preventDefault();
    const type = formPage;
    const recordId = draft._id;
    const payload = { ...draft };
    delete payload._id;
    try {
      await api('/' + type + (recordId ? '/' + recordId : ''), {
        method: recordId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setFormPage('');
      setNotice(recordId ? 'Ndryshimet u ruajtën.' : 'Të dhënat u regjistruan.');
      await refreshData();
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  async function importGradeFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(''); setNotice(''); setImporting(true);
    try {
      const rows = parseGradeCsv(await file.text());
      if (!rows.length) throw new Error('Skedari nuk përmban rreshta për import.');
      const result = await api('/grades/import', { method: 'POST', body: JSON.stringify({ rows }) });
      setNotice('Importi u krye: ' + result.imported + ' nota u ruajtën' + (result.rejected ? ', ' + result.rejected + ' rreshta u refuzuan.' : '.'));
      if (result.errors?.length) setError(result.errors.slice(0, 5).map((item) => 'Rreshti ' + item.row + ': ' + item.issues.join(', ')).join(' · '));
      await refreshData();
    } catch (err) { setError(friendlyError(err)); }
    finally { setImporting(false); event.target.value = ''; }
  }

  function exportGrades() {
    const values = filteredGrades.map((g) => [g.first_name + ' ' + g.last_name, g.email || '', g.course_code, g.course_name, Number(g.grade).toFixed(2), g.recorded_at ? new Date(g.recorded_at).toLocaleDateString('sq-AL') : '']);
    const csv = [['student', 'student_email', 'course_code', 'course_name', 'grade', 'recorded_date'], ...values].map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'raporti-notave.csv'; link.click(); URL.revokeObjectURL(link.href);
  }

  async function removeRecord(type, id, label) {
    if (!window.confirm('A dëshiron ta fshish ' + label + '?')) return;
    try {
      await api('/' + type + '/' + id, { method: 'DELETE' });
      setNotice('Regjistrimi u fshi.');
      await refreshData();
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  const menu = [
    { id: 'dashboard', icon: '▦', label: 'Përmbledhje' },
    { id: 'students', icon: '♙', label: 'Studentët' },
    { id: 'courses', icon: '▤', label: 'Lëndët' },
    { id: 'grades', icon: '✎', label: 'Notat' },
    { id: 'analytics', icon: '▥', label: 'Raportet' },
  ];
  const title = { dashboard: 'Përmbledhje', students: 'Studentët', courses: 'Lëndët', grades: 'Notat', analytics: 'Raportet akademike' };
  const itemLabel = { students: 'studentin', courses: 'lëndën', grades: 'notën' };

  function rowActions(type, item) {
    const id = item.student_id || item.course_id || item.grade_id;
    return <div className="row-actions">
      <button className="text-button" type="button" onClick={() => openForm(type, item)}>Ndrysho</button>
      <button className="text-button danger-button" type="button" onClick={() => removeRecord(type, id, itemLabel[type])}>Fshij</button>
    </div>;
  }

  function renderForm() {
    if (!formPage) return null;
    return <section className="form-panel">
      <div className="panel-heading"><div><h2>{draft._id ? 'Përditëso ' : 'Shto '}{itemLabel[formPage]}</h2><p>Plotëso fushat më poshtë dhe ruaji ndryshimet.</p></div><button className="icon-button" type="button" onClick={() => setFormPage('')} aria-label="Mbyll formularin">×</button></div>
      <form className="student-form" onSubmit={saveRecord}>
        {formPage === 'students' && <>
          <label>Emri<input required value={draft.first_name || ''} onChange={(e) => setDraft({ ...draft, first_name: e.target.value })} /></label>
          <label>Mbiemri<input required value={draft.last_name || ''} onChange={(e) => setDraft({ ...draft, last_name: e.target.value })} /></label>
          <label>Email-i<input required type="email" value={draft.email || ''} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
        </>}
        {formPage === 'courses' && <>
          <label>Emri i lëndës<input required value={draft.course_name || ''} onChange={(e) => setDraft({ ...draft, course_name: e.target.value })} /></label>
          <label>Kodi i lëndës<input required value={draft.course_code || ''} onChange={(e) => setDraft({ ...draft, course_code: e.target.value })} /></label>
        </>}
        {formPage === 'grades' && <>
          <label>Studenti<select required value={draft.student_id || ''} onChange={(e) => setDraft({ ...draft, student_id: e.target.value })}><option value="">Zgjidh studentin</option>{students.map((s) => <option key={s.student_id} value={s.student_id}>{s.first_name} {s.last_name}</option>)}</select></label>
          <label>Lënda<select required value={draft.course_id || ''} onChange={(e) => setDraft({ ...draft, course_id: e.target.value })}><option value="">Zgjidh lëndën</option>{courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_name}</option>)}</select></label>
          <label>Nota (5-10)<input required type="number" min="5" max="10" step="0.01" value={draft.grade || ''} onChange={(e) => setDraft({ ...draft, grade: e.target.value })} /></label>
        </>}
        <button className="primary-button" type="submit">Ruaj të dhënat</button>
      </form>
    </section>;
  }

  function renderStudents() {
    return <section className="table-panel"><div className="panel-heading"><div><h2>Studentët e regjistruar</h2><p>{students.length} studentë në sistem</p></div><label className="search-box"><span aria-hidden="true">⌕</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Kërko sipas emrit ose emailit" aria-label="Kërko student" /></label></div>
      {visibleStudents.length === 0 ? <p className="empty-state">{search ? 'Nuk u gjet student me këto të dhëna.' : 'Nuk ka studentë të regjistruar ende.'}</p> : <div className="table-scroll"><table><thead><tr><th>Studenti</th><th>Email</th><th>Regjistruar</th><th>Veprime</th></tr></thead><tbody>{visibleStudents.map((s) => <tr key={s.student_id}><td><span className="student-name"><span className="student-avatar">{s.first_name[0]}{s.last_name[0]}</span>{s.first_name} {s.last_name}</span></td><td>{s.email}</td><td>{s.created_at ? new Date(s.created_at).toLocaleDateString('sq-AL') : '—'}</td><td>{rowActions('students', s)}</td></tr>)}</tbody></table></div>}
    </section>;
  }

  function renderCourses() {
    return <section className="table-panel"><div className="panel-heading"><div><h2>Lëndët e regjistruara</h2><p>{courses.length} lëndë në sistem</p></div></div>
      {courses.length === 0 ? <p className="empty-state">Nuk ka lëndë të regjistruara ende. Shto lëndën e parë kur të jesh gati.</p> : <div className="table-scroll"><table><thead><tr><th>Kodi</th><th>Emri i lëndës</th><th>Veprime</th></tr></thead><tbody>{courses.map((c) => <tr key={c.course_id}><td>{c.course_code}</td><td>{c.course_name}</td><td>{rowActions('courses', c)}</td></tr>)}</tbody></table></div>}
    </section>;
  }

  const filteredGrades = grades.filter((g) => (!gradeStudentFilter || String(g.student_id) === gradeStudentFilter) && (!gradeCourseFilter || String(g.course_id) === gradeCourseFilter));

  function renderGrades() {
    return <>
      <section className="form-panel import-panel"><div className="panel-heading"><div><h2>Importo notat nga CSV</h2><p>Ngarko deri në 500 rreshta. Rreshtat e pavlefshëm raportohen veçmas.</p></div><a className="text-button" href="/grade-import-template.csv" download>Shkarko modelin CSV</a></div>
        <p className="import-help">Kolonat: <code>student_email</code>, <code>course_code</code>, <code>grade</code>. Përdor email-in e studentit dhe kodin ekzistues të lëndës.</p>
        <label className="file-picker">{importing ? 'Duke importuar…' : 'Zgjidh skedarin CSV'}<input type="file" accept=".csv,text/csv" disabled={importing} onChange={importGradeFile} /></label>
      </section>
      <section className="table-panel"><div className="panel-heading"><div><h2>Rezultatet e studentëve</h2><p>{filteredGrades.length} nga {grades.length} nota · shkalla 5–10</p></div><button className="primary-button" type="button" onClick={exportGrades} disabled={!filteredGrades.length}>Shkarko raportin CSV</button></div>
        <div className="grade-filters"><label>Studenti<select value={gradeStudentFilter} onChange={(e) => setGradeStudentFilter(e.target.value)}><option value="">Të gjithë studentët</option>{students.map((student) => <option key={student.student_id} value={student.student_id}>{student.first_name} {student.last_name}</option>)}</select></label><label>Lënda<select value={gradeCourseFilter} onChange={(e) => setGradeCourseFilter(e.target.value)}><option value="">Të gjitha lëndët</option>{courses.map((course) => <option key={course.course_id} value={course.course_id}>{course.course_name}</option>)}</select></label></div>
        {filteredGrades.length === 0 ? <p className="empty-state">Nuk u gjetën nota për përzgjedhjen e bërë.</p> : <div className="table-scroll"><table><thead><tr><th>Studenti</th><th>Lënda</th><th>Nota</th><th>Data</th><th>Veprime</th></tr></thead><tbody>{filteredGrades.map((g) => <tr key={g.grade_id}><td>{g.first_name} {g.last_name}</td><td>{g.course_name}</td><td className="grade-value">{Number(g.grade).toFixed(2)}</td><td>{g.recorded_at ? new Date(g.recorded_at).toLocaleDateString('sq-AL') : '—'}</td><td>{rowActions('grades', g)}</td></tr>)}</tbody></table></div>}
      </section>
    </>;
  }

  function renderDashboard() {
    return <>
      <section className="summary-grid" aria-label="Treguesit nga databaza">
        <div className="summary-card"><span className="summary-label">Studentë</span><strong className="summary-value">{summary.totalStudents}</strong><span className="summary-hint">Të regjistruar në sistem</span></div>
        <div className="summary-card"><span className="summary-label">Lëndë</span><strong className="summary-value">{summary.totalCourses}</strong><span className="summary-hint">Lëndë të regjistruara</span></div>
        <div className="summary-card"><span className="summary-label">Notat</span><strong className="summary-value">{summary.totalGrades}</strong><span className="summary-hint">Rezultate të ruajtura</span></div>
        <div className="summary-card"><span className="summary-label">Mesatarja e notave</span><strong className="summary-value">{Number(summary.totalGrades) ? Number(summary.averageGrade).toFixed(2) : '—'}</strong><span className="summary-hint">Llogaritur nga notat reale</span></div>
      </section>
      <section className="table-panel"><div className="panel-heading"><div><h2>Rezultatet e fundit</h2><p>Notat e regjistruara së fundmi</p></div><button className="text-button" type="button" onClick={() => setPage('grades')}>Shiko të gjitha</button></div>
        {grades.length === 0 ? <p className="empty-state">Notat do të shfaqen këtu pasi të regjistrohen.</p> : <div className="table-scroll"><table><thead><tr><th>Studenti</th><th>Lënda</th><th>Nota</th><th>Data</th></tr></thead><tbody>{grades.slice(0, 5).map((g) => <tr key={g.grade_id}><td>{g.first_name} {g.last_name}</td><td>{g.course_name}</td><td className="grade-value">{Number(g.grade).toFixed(2)}</td><td>{g.recorded_at ? new Date(g.recorded_at).toLocaleDateString('sq-AL') : '—'}</td></tr>)}</tbody></table></div>}
      </section>
    </>;
  }

  function renderAnalytics() {
    const bands = summary.gradeDistribution || [];
    return <section className="table-panel"><div className="panel-heading"><div><h2>Analiza e notave</h2><p>Shpërndarja e notave · kaluese nga nota 6</p></div></div>
      {grades.length === 0 ? <p className="empty-state">Analitika shfaqet pasi te regjistrohen notat.</p> : <div className="analytics-list">{bands.map((b) => <div className="analytics-row" key={b.label}><div className="analytics-label"><strong>{b.label}</strong><span>{b.count} nota</span></div><div className="analytics-track"><div className="analytics-fill" style={{ width: (b.count / grades.length * 100) + '%' }} /></div></div>)}</div>}
      <div className="analytics-summary"><div><span>Mesatarja</span><strong>{Number(summary.averageGrade).toFixed(2)}</strong></div><div><span>Kalueshmëria</span><strong>{summary.passRate}%</strong></div><div><span>Gjithsej nota</span><strong>{summary.totalGrades}</strong></div></div>
      <div className="forecast-block"><div className="panel-heading"><div><h2>Trendi i rezultateve</h2><p>Vlerësim orientues me regresion linear; nuk zëvendëson notën zyrtare.</p></div></div>
        {forecasts.length === 0 ? <p className="empty-state">Për një vlerësim duhen së paku 3 nota për student. Të dhënat e pakta nuk mjaftojnë për parashikim.</p> : <div className="table-scroll"><table><thead><tr><th>Studenti</th><th>Nota mesatare</th><th>Vlerësimi i radhës</th><th>Trendi</th><th>Vërejtje</th></tr></thead><tbody>{forecasts.map((item) => <tr key={item.student_id}><td>{item.student}</td><td>{item.average.toFixed(2)}</td><td>{item.estimatedNextGrade.toFixed(2)}</td><td>{item.trend}</td><td>{item.needsAttention ? 'Nevojitet përcjellje' : 'Në nivel të qëndrueshëm'}</td></tr>)}</tbody></table></div>}
      </div>
    </section>;
  }

  const canAdd = ['students', 'courses', 'grades'].includes(page);
  const addLabel = { students: '＋ Regjistro student', courses: '＋ Shto lëndë', grades: '＋ Regjistro notë' };

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">SA</span><span>Sistemi<span className="brand-blue"> Akademik</span></span></div><p className="nav-label">SHËRBIMET</p>
      <nav aria-label="Navigimi kryesor">{menu.map((item) => <button type="button" key={item.id} className={'nav-link ' + (page === item.id ? 'active' : '')} onClick={() => { setPage(item.id); setFormPage(''); setError(''); setNotice(''); }}><span className="nav-icon">{item.icon}</span><span>{item.label}</span></button>)}</nav>
      <div className="sidebar-note"><strong>Administrata akademike</strong><span>Studentët, lëndët dhe rezultatet në një vend.</span></div>
    </aside>
    <main className="main-content"><header className="topbar"><span className="breadcrumb">Sistemi akademik / {title[page]}</span><span className="profile"><span className="profile-avatar">A</span><span>Stafi akademik</span></span></header>
      <section className="page-heading"><div><p className="eyebrow">SISTEMI AKADEMIK</p><h1>{page === 'dashboard' ? 'Menaxhimi i rezultateve akademike' : title[page]}</h1><p className="page-description">Regjistro studentët, menaxho lëndët dhe përcilli rezultatet akademike.</p></div>{canAdd && <button className="primary-button" type="button" onClick={() => openForm(page)}>{addLabel[page]}</button>}</section>
      {notice && <p className="success-message" role="status">{notice}</p>}
      {error && <div className="error-message" role="alert"><span>{error}</span><button className="retry-button" type="button" onClick={refreshData}>Provo përsëri</button></div>}
      {renderForm()}
      {loading ? <section className="table-panel"><p className="empty-state">Duke ngarkuar të dhënat…</p></section> : page === 'dashboard' ? renderDashboard() : page === 'analytics' ? renderAnalytics() : page === 'students' ? renderStudents() : page === 'courses' ? renderCourses() : renderGrades()}
      <footer className="footer-note">Sistemi për menaxhimin dhe analizimin e notave të studentëve · Të dhënat ruhen në databazën akademike.</footer>
    </main>
  </div>;
}
export default App;