import React from "react";
import { Award, BookOpen, Calculator, ListChecks } from "lucide-react";
import Table from "../../components/Table";
import { Card, Distribution, Grade, Page, Points, Stats } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { confirmAction, failure, success } from "../../notify";
import { date, decimal } from "../../format";

function StudentDashboard() {
  const courses = useData("/student/courses", []);
  const { data: s, reload } = useData("/student/summary", {});
  const { data: a } = useData("/student/analysis", { shperndarja: [], mesatarja: null });
  const { data: grades } = useData("/student/grades", []);
  const drop = async (c) => {
    if (!await confirmAction(`Të çregjistrohesh nga ${c.emertimi}?`, "Vendi yt i lirohet një studenti tjetër.", "Po, çregjistrohu")) return;
    try {
      await api.delete(`/student/enrollments/${c.id}`);
      success("U çregjistrove nga lënda");
    } catch (err) {
      failure(errorMessage(err));
    }
    courses.reload();
    reload();
  };
  return (
    <Page title="Paneli i studentit" error={courses.error}>
      <Stats items={[["Nota gjithsej", a.vleresime ?? "–", ListChecks], ["Mesatarja (pikë)", decimal(a.mesatarja), Calculator], ["Lëndë në vijim", s.active ?? "–", BookOpen], ["ECTS të fituara", s.credits ?? "–", Award]]} />
      <div className="mb-6 grid items-start gap-6 lg:grid-cols-2">
        <Card title="Shpërndarja sipas lëndëve" note="Nota që i përgjigjet mesatares në secilën lëndë"><Distribution rows={a.shperndarja} /></Card>
        <Card title="Notat e fundit">
          {!grades.length && <p className="text-sm text-slate-600">Ende nuk ke nota.</p>}
          <ul className="space-y-2">{grades.slice(0, 5).map((g) => <li key={g.id} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2"><div><p className="font-medium text-slate-900">{g.emertimi}</p><p className="text-sm text-slate-600">{g.lloji} · {date(g.data)}</p></div><Points value={g.pike} nota={g.nota} /></li>)}</ul>
        </Card>
      </div>
      <Table title="Lëndët e mia" rows={courses.data} loading={courses.loading} empty="Nuk je i regjistruar në asnjë lëndë." columns={[
        { key: "kodi", label: "Kodi" }, { key: "emertimi", label: "Lënda", render: (c) => <span className="font-medium text-slate-900">{c.emertimi}</span> }, { key: "profesori", label: "Profesori" }, { key: "kredite", label: "ECTS", right: true },
        { key: "mesatarja", label: "Mesatarja", render: (c) => <Points value={c.mesatarja} nota={c.nota_sugjeruar} /> }, { key: "nota", label: "Nota përfundimtare", render: (c) => <Grade row={c} /> },
        { key: "actions", label: "", right: true, render: (c) => c.statusi === "active" && !c.vleresime && <button type="button" onClick={() => drop(c)} className="btn-danger btn-small">Çregjistrohu</button> },
      ]} />
    </Page>
  );
}

export default StudentDashboard;
