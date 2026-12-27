import React, { useState } from "react";
import { Calculator, CircleCheck, GraduationCap, ListChecks } from "lucide-react";
import BarChart from "../../components/BarChart";
import Table from "../../components/Table";
import { Card, Page, Stats } from "../../components/ui";
import useData from "../../useData";
import { decimal, percent } from "../../format";

function Analytics() {
  const [filter, setFilter] = useState({ year: "", season: "", program: "" });
  const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
  const { data, error, loading } = useData(`/admin/analytics/overview?${query}`, null);
  const select = (key, all, options) => (
    <select aria-label={all} value={filter[key]} onChange={(e) => setFilter({ ...filter, [key]: e.target.value })} className="input w-auto">
      <option value="">{all}</option>{options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
  return (
    <Page title="Raportet e notave" subtitle="Regjistrimet dhe notat e të gjithë semestrave. Të dhënat historike janë sintetike." error={error}
      actions={data && <>{select("year", "Të gjitha vitet", data.options.years)}{select("season", "Të dy semestrat", ["Dimëror", "Veror"])}{select("program", "Të gjitha programet", data.options.programs)}</>}>
      {!data && loading && <p className="text-sm text-slate-600">Duke u ngarkuar...</p>}
      {data && (
        <>
          <Stats items={[["Nota dhe regjistrime", data.totals.enrollments, ListChecks], ["Studentë", data.totals.students, GraduationCap], ["Nota mesatare", decimal(data.totals.avg_grade), Calculator], ["Kalueshmëria", percent(data.totals.pass_rate), CircleCheck]]} />
          <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <Card title="Regjistrimet sipas semestrit" note="D = Dimëror, V = Veror">
              <BarChart unit="regjistrime" data={data.byTerm.map((t) => ({ label: t.term, short: `${t.term[0]} ${t.term.slice(-7, -5)}/${t.term.slice(-2)}`, value: t.enrollments }))} />
            </Card>
            <Card title="Shpërndarja e notave" note="Nota 5 do të thotë se studenti nuk ka kaluar">
              <BarChart unit="nota" data={data.grades.map((g) => ({ label: `Nota ${g.grade}`, short: g.grade, value: g.total }))} />
            </Card>
          </div>
          <Table rows={data.byCourse.map((c) => ({ ...c, id: c.course_code }))} search="Kërko lëndën" exportName="raporti-i-lendeve" pageSize={12} columns={[
            { key: "course_code", label: "Kodi" }, { key: "course_name", label: "Lënda" }, { key: "enrollments", label: "Regjistrime", right: true },
            { key: "avg_grade", label: "Nota mesatare", right: true, value: (c) => decimal(c.avg_grade), render: (c) => decimal(c.avg_grade) },
            { key: "pass_rate", label: "Kalueshmëria", right: true, value: (c) => percent(c.pass_rate), render: (c) => percent(c.pass_rate) },
          ]} />
        </>
      )}
    </Page>
  );
}

export default Analytics;
