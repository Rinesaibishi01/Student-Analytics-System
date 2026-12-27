import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import AssessmentTable from "../../components/AssessmentTable";
import FormCard from "../../components/FormCard";
import { Card, GradingScale, Page } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { confirmAction, failure, success } from "../../notify";
import { decimal, percent, today } from "../../format";

function ManageGrades() {
  const [params] = useSearchParams();
  const grades = useData("/professor/grades", []);
  const students = useData("/professor/students", []);
  const { data: a, reload } = useData("/professor/analysis", { vleresime: 0, mesatarja: null, kalueshmeria: null });
  const open = students.data.filter((s) => s.statusi === "active");
  const courses = [...new Map(open.map((s) => [String(s.course_id), s.emertimi]))];
  const wanted = open.find((s) => String(s.id) === params.get("student"));
  const [picked, setPicked] = useState(null);
  const course = picked ?? (wanted ? String(wanted.course_id) : courses[0]?.[0] ?? "");

  const refresh = () => { grades.reload(); reload(); };
  const add = async (values) => {
    await api.post("/professor/grades", values);
    refresh();
    success("Nota u shtua");
  };
  const remove = async (g) => {
    if (!await confirmAction("Ta fshij këtë notë?", `${g.firstname} ${g.lastname}, ${g.emertimi}, ${g.lloji}: ${g.pike} pikë`)) return;
    try {
      await api.delete(`/professor/grades/${g.id}`);
      success("Nota u fshi");
    } catch (err) {
      failure(errorMessage(err));
    }
    refresh();
  };

  return (
    <Page title="Menaxho notat" error={grades.error || students.error}>
      <div className="mb-6 grid items-start gap-6 lg:grid-cols-2">
        <div>
          <label className="mb-3 flex items-center gap-3 text-sm font-medium text-slate-700">Lënda
            <select value={course} onChange={(e) => setPicked(e.target.value)} className="input">{courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          </label>
          {students.loading ? <p className="text-sm text-slate-600">Duke u ngarkuar...</p> : (
            <FormCard key={course} title="Shto notë" submitLabel="Shto notën" className="" columns="sm:grid-cols-2" keep={["lloji", "data"]} onSubmit={add} fields={[
              { name: "enrollment_id", label: "Studenti", required: true, full: true, initial: wanted && String(wanted.course_id) === course ? wanted.id : "", options: open.filter((s) => String(s.course_id) === course).map((s) => [s.id, `${s.lastname} ${s.firstname} (${s.numri_studentit})`]) },
              { name: "pike", label: "Pikët (0–100)", type: "number", min: 0, max: 100, step: "0.5", required: true }, { name: "lloji", label: "Lloji", required: true, options: ["Kuiz", "Detyrë", "Projekt", "Provim"].map((x) => [x, x]) },
              { name: "data", label: "Data", type: "date", required: true, max: today(), initial: today() }, { name: "komenti", label: "Komenti", maxLength: 255 },
            ]} />
          )}
        </div>
        <div className="space-y-6">
          <Card title="Statistikat e notave">
            <dl className="grid grid-cols-3 gap-3 text-center">
              {[["Nota gjithsej", a.vleresime], ["Mesatarja", decimal(a.mesatarja, 1)], ["Kalueshmëria", percent(a.kalueshmeria)]].map(([label, value]) => <div key={label} className="flex flex-col-reverse rounded-md border border-slate-200 p-3"><dt className="text-sm text-slate-600">{label}</dt><dd className="text-xl font-semibold tabular-nums text-blue-700">{value}</dd></div>)}
            </dl>
          </Card>
          <Card title="Shkalla e notimit" note="Mesatarja: provimi 40%, kuizi, detyra dhe projekti nga 20%"><GradingScale /></Card>
        </div>
      </div>
      <AssessmentTable title="Notat e fundit" rows={grades.data} loading={grades.loading} search="Kërko studentin" exportName="notat-e-mia" hide={["profesori"]} filters={[{ key: "emertimi", label: "Të gjitha lëndët" }, { key: "lloji", label: "Të gjitha llojet" }]}
        extra={[{ key: "actions", label: "", value: () => "", right: true, render: (g) => (g.statusi === "active" ? <button type="button" onClick={() => remove(g)} className="btn-danger btn-small">Fshi</button> : <span className="text-slate-600">E mbyllur</span>) }]} />
    </Page>
  );
}

export default ManageGrades;
