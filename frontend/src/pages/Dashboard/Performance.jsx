import React, { useState } from "react";
import LineChart from "../../components/LineChart";
import { Card, GradingScale, Page, Points } from "../../components/ui";
import useData from "../../useData";
import { date, decimal } from "../../format";

function Performance() {
  const { data: grades, error, loading } = useData("/student/grades", []);
  const { data: courses } = useData("/student/courses", []);
  const scored = courses.filter((c) => c.mesatarja !== null);
  const [picked, setPicked] = useState("");
  const course = scored.find((c) => String(c.id) === picked) || scored[0];
  if (!course) return <Page title="Analiza e performancës" error={error}><p className="card p-6 text-sm text-slate-600">{loading ? "Duke u ngarkuar..." : "Analiza shfaqet pasi të kesh notën e parë."}</p></Page>;
  const points = grades.filter((g) => g.enrollment_id === course.id).reverse();
  const best = [...scored].sort((a, b) => b.mesatarja - a.mesatarja);
  return (
    <Page title="Analiza e performancës" error={error}>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Ecuria e notave" actions={<select aria-label="Lënda" value={course.id} onChange={(e) => setPicked(e.target.value)} className="input w-auto">{scored.map((c) => <option key={c.id} value={c.id}>{c.emertimi}</option>)}</select>}>
          <LineChart data={points.map((g) => ({ label: `${g.lloji}, ${date(g.data)}`, short: g.lloji, date: date(g.data).slice(0, 6), value: g.pike }))} />
        </Card>
        <Card title="Përmbledhja">
          <p className="text-center text-sm text-slate-600">{course.emertimi}</p>
          <p className="text-center text-5xl font-semibold tabular-nums text-slate-900">{decimal(course.mesatarja, 1)}</p>
          <p className="mt-2 text-center"><Points value={course.mesatarja} nota={course.nota_sugjeruar} /></p>
          <dl className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-sm">
            {[["Vlerësime", points.length], ["Më e larta", `${Math.max(...points.map((p) => p.pike))} pikë`], ["Më e ulëta", `${Math.min(...points.map((p) => p.pike))} pikë`]].map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        </Card>
        <Card className="lg:col-span-2" title="Krahasimi i lëndëve">
          <ul className="space-y-3">{best.map((c) => <li key={c.id} className="text-sm"><div className="flex justify-between"><span>{c.emertimi}</span><span className="tabular-nums">{decimal(c.mesatarja, 1)} pikë</span></div><div className="mt-1 h-2 rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-600" style={{ width: `${c.mesatarja}%` }} /></div></li>)}</ul>
        </Card>
        <Card title="Shkalla e notimit"><GradingScale /></Card>
      </div>
    </Page>
  );
}

export default Performance;
