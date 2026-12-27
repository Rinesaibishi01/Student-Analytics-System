import React, { useState } from "react";
import { Link } from "react-router-dom";
import FormModal from "../../components/FormModal";
import Table from "../../components/Table";
import { Grade, Page, Points } from "../../components/ui";
import api from "../../api";
import useData from "../../useData";
import { success } from "../../notify";
import { decimal } from "../../format";

function EnrolledStudents() {
  const { data, error, loading, reload } = useData("/professor/students", []);
  const [row, setRow] = useState(null);
  return (
    <Page title="Studentët e mi" error={error}>
      <Table title="Lista e studentëve" rows={data} loading={loading} search="Kërko studentin" exportName="studentet-e-mi" filters={[{ key: "emertimi", label: "Të gjitha lëndët" }]} empty="Ende nuk ka studentë në lëndët e tua." columns={[
        { key: "numri_studentit", label: "Numri" }, { key: "name", label: "Studenti", value: (s) => `${s.firstname} ${s.lastname}`, render: (s) => <span className="font-medium text-slate-900">{s.firstname} {s.lastname}</span> }, { key: "emertimi", label: "Lënda" },
        { key: "vleresime", label: "Vlerësime", right: true }, { key: "mesatarja", label: "Mesatarja", value: (s) => decimal(s.mesatarja), render: (s) => <Points value={s.mesatarja} nota={s.nota_sugjeruar} /> },
        { key: "nota", label: "Nota përfundimtare", value: (s) => s.nota ?? "Në vijim", render: (s) => <Grade row={s} /> },
        { key: "actions", label: "", value: () => "", right: true, render: (s) => (
          <div className="flex justify-end gap-2">
            {s.statusi === "active" && <Link to={`/manage-grades?student=${s.id}`} className="btn-edit btn-small">Shto notë</Link>}
            <button type="button" onClick={() => setRow(s)} className="btn-secondary btn-small">{s.nota ? "Ndrysho përfundimtaren" : "Mbyll notën"}</button>
          </div>
        ) },
      ]} />
      {row && (
        <FormModal title="Nota përfundimtare" initial={{ nota: row.nota ?? row.nota_sugjeruar }} submitLabel="Ruaj notën" onClose={() => setRow(null)}
          fields={[{ name: "nota", label: "Nota", required: true, full: true, options: [[5, "5 (nuk kalon)"], [6, "6"], [7, "7"], [8, "8"], [9, "9"], [10, "10"]] }]}
          onSubmit={async (v) => { await api.put(`/professor/enrollments/${row.id}/grade`, v); setRow(null); reload(); success("Nota përfundimtare u ruajt"); }}>
          <p className="mb-4 text-sm">{row.firstname} {row.lastname}, {row.emertimi}. {row.mesatarja === null ? "Studenti nuk ka asnjë vlerësim." : `Mesatarja është ${decimal(row.mesatarja)} pikë, që i përgjigjet notës ${row.nota_sugjeruar}.`} Pas ruajtjes, vlerësimet nuk ndryshohen më.</p>
        </FormModal>
      )}
    </Page>
  );
}

export default EnrolledStudents;
