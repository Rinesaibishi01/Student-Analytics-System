import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, GraduationCap, ListChecks, Presentation } from "lucide-react";
import Table from "../../components/Table";
import { Card, Distribution, Page, Points, Stats } from "../../components/ui";
import useData from "../../useData";
import { dateTime, decimal, percent } from "../../format";

function DashboardAdmin() {
  const { data, error } = useData("/admin/dashboard", { totals: {}, activity: [] });
  const { data: a } = useData("/admin/grades/analysis", { shperndarja: [], lendet: [], ne_rrezik: [], mesatarja: null, kalueshmeria: null });
  const { data: waiting } = useData("/admin/waiting-list", []);
  const t = data.totals;
  return (
    <Page title="Paneli i administratorit" error={error}>
      <Stats items={[["Studentë", t.students ?? "–", GraduationCap], ["Profesorë", t.professors ?? "–", Presentation], ["Lëndë", t.courses ?? "–", BookOpen], ["Nota të vendosura", t.assessments ?? "–", ListChecks]]} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Shpërndarja e notave" note={`Mesatarja ${decimal(a.mesatarja)} pikë, kalueshmëria ${percent(a.kalueshmeria)}`}><Distribution rows={a.shperndarja} /></Card>
        <Table title="Mesatarja sipas lëndës" rows={a.lendet} pageSize={6} empty="Ende nuk ka nota." columns={[{ key: "emertimi", label: "Lënda" }, { key: "studente", label: "Studentë", right: true }, { key: "mesatarja", label: "Mesatarja (pikë)", right: true, render: (c) => decimal(c.mesatarja) }]} />
        <Table title="Studentë në rrezik (nën 50 pikë)" rows={a.ne_rrezik} pageSize={5} empty="Asnjë student nuk është nën 50 pikë." columns={[{ key: "name", label: "Studenti", render: (s) => <Link to={`/students/${s.student_id}`} className="font-medium text-blue-700 hover:underline">{s.firstname} {s.lastname}</Link> }, { key: "emertimi", label: "Lënda" }, { key: "mesatarja", label: "Mesatarja", render: (s) => <Points value={s.mesatarja} nota={s.nota_sugjeruar} /> }]} />
        <Card title="Aktiviteti i fundit" actions={waiting.length > 0 && <Link to="/waiting-list" className="text-sm font-medium text-blue-700 underline">{waiting.length} kërkesa në pritje</Link>}>
          {!data.activity.length && <p className="text-sm text-slate-600">Ende nuk ka aktivitet.</p>}
          <ul className="divide-y divide-slate-200">{data.activity.map((x) => <li key={x.event_id} className="py-2 text-sm first:pt-0"><p className="text-slate-900">{x.description}</p><p className="text-xs text-slate-600">{dateTime(x.occurred_at)}</p></li>)}</ul>
        </Card>
      </div>
    </Page>
  );
}

export default DashboardAdmin;
