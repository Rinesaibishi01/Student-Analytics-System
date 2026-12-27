import React from "react";
import Table from "../../components/Table";
import { Page, Seats } from "../../components/ui";
import useData from "../../useData";
import useCrud from "../../useCrud";

function Courses() {
  const { data, error, loading, reload } = useData("/courses", []);
  const { data: professors } = useData("/professors", []);
  const { data: semesters } = useData("/semesters", []);
  const crud = useCrud({
    url: "/courses", noun: "lëndën", newNoun: "lëndë", name: (c) => c.emertimi, reload,
    fields: [
      { name: "kodi", label: "Kodi", required: true, placeholder: "p.sh. CS101" }, { name: "emertimi", label: "Emërtimi", required: true },
      { name: "kredite", label: "Kredite (ECTS)", type: "number", min: 1, max: 30, required: true }, { name: "kapaciteti", label: "Kapaciteti", type: "number", min: 1, max: 1000, required: true },
      { name: "professor_id", label: "Profesori", options: professors.map((p) => [p.id, `${p.firstname} ${p.lastname}`]) },
      { name: "semester_id", label: "Semestri", options: semesters.map((s) => [s.id, `${s.emertimi} ${s.viti_akademik}`]) },
      { name: "pershkrimi", label: "Përshkrimi", type: "textarea", full: true },
    ],
  });
  return (
    <Page title="Menaxho lëndët" subtitle={`${data.length} lëndë`} error={error}>
      {crud.form}
      <Table title="Të gjitha lëndët" rows={data} loading={loading} search="Kërko me kod, emër ose profesor" exportName="lendet" filters={[{ key: "profesori", label: "Të gjithë profesorët" }]} pageSize={12} columns={[
        { key: "kodi", label: "Kodi" }, { key: "emertimi", label: "Lënda", render: (c) => <span className="font-medium text-slate-900">{c.emertimi}</span> },
        { key: "profesori", label: "Profesori" }, { key: "semestri", label: "Semestri", value: (c) => `${c.semestri ?? ""} ${c.viti_akademik ?? ""}`, render: (c) => (c.semestri ? `${c.semestri} ${c.viti_akademik}` : "–") },
        { key: "kredite", label: "ECTS", right: true },
        { key: "te_regjistruar", label: "Vendet", value: (c) => `${c.te_regjistruar}/${c.kapaciteti}`, render: (c) => <Seats taken={c.te_regjistruar} capacity={c.kapaciteti} /> },
        crud.actions,
      ]} />
      {crud.modal}
    </Page>
  );
}

export default Courses;
