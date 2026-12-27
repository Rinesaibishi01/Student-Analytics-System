import React from "react";
import { KeyRound } from "lucide-react";
import Table from "../../components/Table";
import { Badge, Page } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { confirmAction, failure, showPassword } from "../../notify";

const ROLES = { admin: ["Administrator", "red"], professor: ["Profesor", "green"], student: ["Student", "blue"] };

function Users() {
  const { data, error, loading } = useData("/admin/users", []);
  const reset = async (u) => {
    if (!await confirmAction("Të krijoj fjalëkalim të ri?", `${u.firstname} ${u.lastname} nuk do të mund të kyçet më me të vjetrin.`, "Po, krijoje")) return;
    try {
      const res = await api.post(`/admin/users/${u.id}/password`);
      showPassword(res.data.email, res.data.temporaryPassword, "Fjalëkalimi u ndryshua");
    } catch (err) {
      failure(errorMessage(err));
    }
  };
  return (
    <Page title="Menaxho përdoruesit" subtitle="Studentët dhe profesorët e rinj shtohen te faqet e tyre." error={error}>
      <Table title="Të gjithë përdoruesit" rows={data.map((u) => ({ ...u, roli: ROLES[u.role][0] }))} loading={loading} search="Kërko me emër ose email" filters={[{ key: "roli", label: "Të gjitha rolet" }]} columns={[
        { key: "id", label: "ID" }, { key: "name", label: "Emri", value: (u) => `${u.firstname} ${u.lastname}`, render: (u) => `${u.firstname} ${u.lastname}` }, { key: "email", label: "Email" },
        { key: "roli", label: "Roli", render: (u) => <Badge tone={ROLES[u.role][1]}>{u.roli}</Badge> },
        { key: "actions", label: "", value: () => "", right: true, render: (u) => <button type="button" onClick={() => reset(u)} className="btn-secondary btn-small"><KeyRound size={14} aria-hidden="true" />Fjalëkalim i ri</button> },
      ]} />
    </Page>
  );
}

export default Users;
