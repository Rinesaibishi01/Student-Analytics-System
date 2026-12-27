import React from "react";
import Table from "./Table";
import { Badge, Points } from "./ui";
import { date } from "../format";

// Lista e vlerësimeve; hide heq kolonat që roli nuk i duhen
function AssessmentTable({ hide = [], extra = [], ...props }) {
  const columns = [
    { key: "name", label: "Studenti", value: (a) => `${a.firstname} ${a.lastname}`, render: (a) => <span className="font-medium text-slate-900">{a.firstname} {a.lastname}</span> },
    { key: "emertimi", label: "Lënda" }, { key: "profesori", label: "Profesori" },
    { key: "lloji", label: "Lloji", render: (a) => <Badge>{a.lloji}</Badge> },
    { key: "pike", label: "Pikët (nota)", value: (a) => a.pike, render: (a) => <Points value={a.pike} nota={a.nota} /> },
    { key: "komenti", label: "Komenti" }, { key: "data", label: "Data", value: (a) => date(a.data), render: (a) => date(a.data) }, ...extra,
  ].filter((c) => !hide.includes(c.key));
  return <Table empty="Ende nuk ka nota." columns={columns} {...props} />;
}

export default AssessmentTable;
