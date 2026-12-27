import React from "react";
import Table from "../../components/Table";
import { Page, Seats } from "../../components/ui";
import useData from "../../useData";

function LendetMia() {
  const { data, error, loading } = useData("/professor/courses", []);
  return (
    <Page title="Lëndët e mia" error={error}>
      <Table rows={data} loading={loading} empty="Nuk ke lëndë të caktuara." columns={[
        { key: "kodi", label: "Kodi" }, { key: "emertimi", label: "Lënda", render: (c) => <span className="font-medium text-slate-900">{c.emertimi}</span> }, { key: "kredite", label: "ECTS", right: true }, { key: "vendet", label: "Studentë", render: (c) => <Seats taken={c.te_regjistruar} capacity={c.kapaciteti} /> },
      ]} />
    </Page>
  );
}

export default LendetMia;
