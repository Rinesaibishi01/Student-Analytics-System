import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Table from "../../components/Table";
import { Grade, Page, Stats } from "../../components/ui";
import useData from "../../useData";
import { date, decimal } from "../../format";

// Kartela e studentit
function StudentProfile() {
  const { id } = useParams();
  const { data: s, error, loading } = useData(`/students/${id}`, null);
  const back = <Link to="/students" className="btn-secondary"><ArrowLeft size={16} aria-hidden="true" />Kthehu te lista</Link>;
  if (!s) return <Page title="Kartela e studentit" error={error} actions={back}>{loading && <p className="text-sm text-slate-600">Duke u ngarkuar...</p>}</Page>;
  return (
    <Page title={`${s.firstname} ${s.lastname}`} subtitle={`${s.numri_studentit} · ${s.programi} · Viti ${s.viti_studimit} · ${s.email}`} error={error} actions={back}>
      <Stats items={[["Lëndë gjithsej", s.kurse], ["Lëndë në vijim", s.courses.filter((c) => c.statusi === "active").length], ["ECTS të fituara", s.kredite], ["Nota mesatare", decimal(s.mesatarja)]]} />
      <Table rows={s.courses} empty="Studenti nuk është regjistruar në asnjë lëndë." exportName={`kartela-${s.numri_studentit}`} columns={[
        { key: "kodi", label: "Kodi" }, { key: "emertimi", label: "Lënda" }, { key: "semestri", label: "Semestri" },
        { key: "data_regjistrimit", label: "Regjistruar më", value: (c) => date(c.data_regjistrimit), render: (c) => date(c.data_regjistrimit) },
        { key: "kredite", label: "ECTS", right: true },
        { key: "nota", label: "Rezultati", value: (c) => c.nota ?? "Në vijim", render: (c) => <Grade row={c} /> },
      ]} />
    </Page>
  );
}

export default StudentProfile;
