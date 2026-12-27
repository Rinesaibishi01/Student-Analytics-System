import React from "react";
import Table from "../../components/Table";
import { Page } from "../../components/ui";
import useData from "../../useData";
import useCrud from "../../useCrud";
import { EMAIL_NOTE } from "../../format";

function DashboardTeachers() {
  const { data, error, loading, reload } = useData("/professors", []);
  const { data: departments } = useData("/departments", []);
  const crud = useCrud({
    url: "/professors", note: EMAIL_NOTE, noun: "profesorin", newNoun: "profesor", name: (p) => `${p.firstname} ${p.lastname}`, reload,
    fields: [
      { name: "firstname", label: "Emri", required: true }, { name: "lastname", label: "Mbiemri", required: true },
      { name: "telefoni", label: "Telefoni", type: "tel" },
      { name: "department_id", label: "Departamenti", options: departments.map((d) => [d.id, d.emri_departamentit]) },
      { name: "universiteti", label: "Universiteti" }, { name: "adresa", label: "Adresa", full: true },
    ],
  });
  return (
    <Page title="Menaxho profesorët" subtitle={`${data.length} profesorë`} error={error}>
      {crud.form}
      <Table title="Të gjithë profesorët" rows={data} loading={loading} search="Kërko me emër ose email" exportName="profesoret" filters={[{ key: "departamenti", label: "Të gjitha departamentet" }]} columns={[
        { key: "name", label: "Profesori", value: (p) => `${p.firstname} ${p.lastname}`, render: (p) => <span className="font-medium text-slate-900">{p.firstname} {p.lastname}</span> },
        { key: "email", label: "Email" }, { key: "departamenti", label: "Departamenti" }, { key: "telefoni", label: "Telefoni" }, crud.actions,
      ]} />
      {crud.modal}
    </Page>
  );
}

export default DashboardTeachers;
