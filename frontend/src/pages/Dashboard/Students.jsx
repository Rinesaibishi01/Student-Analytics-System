import React from "react";
import { Link } from "react-router-dom";
import Table from "../../components/Table";
import { Page } from "../../components/ui";
import useData from "../../useData";
import useCrud from "../../useCrud";
import { decimal, EMAIL_NOTE, PROGRAMS } from "../../format";

function Students() {
  const { data, error, loading, reload } = useData("/students", []);
  const programs = [...new Set([...PROGRAMS, ...data.map((s) => s.programi)])];
  const crud = useCrud({
    url: "/students", note: EMAIL_NOTE, noun: "studentin", name: (s) => `${s.firstname} ${s.lastname}`, reload,
    fields: [
      { name: "firstname", label: "Emri", required: true }, { name: "lastname", label: "Mbiemri", required: true },
      { name: "numri_studentit", label: "Numri i studentit", required: true, placeholder: "p.sh. ST900100" },
      { name: "viti_studimit", label: "Viti i studimit", required: true, options: [1, 2, 3, 4, 5, 6].map((y) => [y, `Viti ${y}`]) },
      { name: "programi", label: "Programi", required: true, options: programs.map((p) => [p, p]) },
    ],
  });
  const columns = [
    { key: "numri_studentit", label: "Numri" },
    { key: "name", label: "Studenti", value: (s) => `${s.firstname} ${s.lastname} ${s.email}`, render: (s) => <><Link to={`/students/${s.id}`} className="font-medium text-blue-700 hover:underline">{s.firstname} {s.lastname}</Link><span className="block text-slate-600">{s.email}</span></> },
    { key: "programi", label: "Programi" },
    { key: "viti_studimit", label: "Viti", right: true },
    { key: "kurse", label: "Lëndë", right: true },
    { key: "kredite", label: "ECTS", right: true },
    { key: "mesatarja", label: "Mesatarja", right: true, value: (s) => decimal(s.mesatarja), render: (s) => decimal(s.mesatarja) },
    crud.actions,
  ];
  return (
    <Page title="Menaxho studentët" subtitle={`${data.length} studentë të regjistruar`} error={error}>
      {crud.form}
      <Table title="Të gjithë studentët" columns={columns} rows={data} loading={loading} search="Kërko me emër, numër ose email" exportName="studentet" filters={[{ key: "programi", label: "Të gjitha programet" }, { key: "viti_studimit", label: "Të gjitha vitet" }]} />
      {crud.modal}
    </Page>
  );
}

export default Students;
