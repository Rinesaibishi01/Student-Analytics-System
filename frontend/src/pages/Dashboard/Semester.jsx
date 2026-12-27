import React from "react";
import Table from "../../components/Table";
import { Page } from "../../components/ui";
import useData from "../../useData";
import useCrud from "../../useCrud";

function Semesters() {
  const { data, error, loading, reload } = useData("/semesters", []);
  const crud = useCrud({
    url: "/semesters", noun: "semestrin", newNoun: "semestër", name: (s) => `${s.emertimi} ${s.viti_akademik}`, reload,
    fields: [
      { name: "emertimi", label: "Semestri", required: true, options: [["Semestri Dimëror", "Semestri Dimëror"], ["Semestri Veror", "Semestri Veror"]] },
      { name: "viti_akademik", label: "Viti akademik", required: true, placeholder: "2026-2027", pattern: "\\d{4}-\\d{4}" },
    ],
  });
  return (
    <Page title="Semestrat" error={error}>
      {crud.form}
      <Table title="Të gjithë semestrat" rows={data} loading={loading} columns={[{ key: "emertimi", label: "Semestri" }, { key: "viti_akademik", label: "Viti akademik" }, crud.actions]} />
      {crud.modal}
    </Page>
  );
}

export default Semesters;
