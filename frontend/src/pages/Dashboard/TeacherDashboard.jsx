import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, Calculator, PencilLine, Users } from "lucide-react";
import Table from "../../components/Table";
import { Card, Distribution, Page, Points, Stats } from "../../components/ui";
import useData from "../../useData";
import { decimal } from "../../format";

function TeacherDashboard() {
  const { data: s, error } = useData("/professor/summary", {});
  const { data: courses } = useData("/professor/courses", []);
  const { data: a } = useData("/professor/analysis", { shperndarja: [], lendet: [], ne_rrezik: [], mesatarja: null });
  const average = new Map(a.lendet.map((c) => [c.id, c.mesatarja]));
  return (
    <Page title="Paneli i profesorit" error={error} actions={<Link to="/manage-grades" className="btn-primary"><PencilLine size={16} aria-hidden="true" />Shto notë</Link>}>
      <Stats items={[["Lëndët e mia", s.courses ?? "–", BookOpen], ["Studentë gjithsej", s.students ?? "–", Users], ["Nota të vendosura", a.vleresime ?? "–", PencilLine], ["Mesatarja (pikë)", decimal(a.mesatarja), Calculator]]} />
      <Card title="Lëndët e mia" className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {courses.map((c) => <div key={c.id} className="rounded-md border border-blue-500 p-4"><h3 className="font-semibold text-slate-900">{c.emertimi}</h3><p className="mb-3 text-sm text-slate-600">{c.te_regjistruar} studentë aktivë · mesatarja {decimal(average.get(c.id), 1)}</p><Link to="/EnrolledStudents" className="btn-primary btn-small">Shiko studentët</Link></div>)}
        </div>
      </Card>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Shpërndarja e notave"><Distribution rows={a.shperndarja} /></Card>
        <Table title="Studentë në rrezik (nën 50 pikë)" rows={a.ne_rrezik} pageSize={6} empty="Asnjë student nuk është nën 50 pikë." columns={[{ key: "name", label: "Studenti", render: (x) => `${x.firstname} ${x.lastname}` }, { key: "emertimi", label: "Lënda" }, { key: "mesatarja", label: "Mesatarja", render: (x) => <Points value={x.mesatarja} nota={x.nota_sugjeruar} /> }]} />
      </div>
    </Page>
  );
}

export default TeacherDashboard;
