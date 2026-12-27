import React, { useState } from "react";
import Table from "../../components/Table";
import { Badge, Page } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { confirmAction, failure, success } from "../../notify";
import { dateTime } from "../../format";

function AdminWaitingList() {
  const { data, error, loading, reload } = useData("/admin/waiting-list", []);
  const [busy, setBusy] = useState(false);
  const act = async (request, message) => {
    setBusy(true);
    try {
      await request();
      success(message);
    } catch (err) {
      failure(errorMessage(err));
    }
    await reload();
    setBusy(false);
  };
  const reject = async (w) => {
    if (await confirmAction("Ta refuzoj kërkesën?", `${w.firstname} ${w.lastname} · ${w.emertimi}`, "Po, refuzoje")) act(() => api.delete(`/admin/waiting-list/${w.id}`), "Kërkesa u refuzua");
  };
  return (
    <Page title="Lista e Pritjes" subtitle="Kërkesat e studentëve për regjistrim në lëndë, nga më e hershmja" error={error}>
      <Table rows={data} loading={loading} search="Kërko studentin ose lëndën" empty="Nuk ka kërkesa për shqyrtim." columns={[
        { key: "name", label: "Studenti", value: (w) => `${w.firstname} ${w.lastname} ${w.numri_studentit}`, render: (w) => <><span className="font-medium text-slate-900">{w.firstname} {w.lastname}</span><span className="block text-slate-600">{w.numri_studentit}</span></> },
        { key: "emertimi", label: "Lënda" },
        { key: "data_aplikimit", label: "Dërguar më", value: (w) => dateTime(w.data_aplikimit), render: (w) => dateTime(w.data_aplikimit) },
        { key: "vende", label: "Vende të lira", value: (w) => w.vende_te_lira, render: (w) => (w.vende_te_lira ? <Badge tone="green">{w.vende_te_lira} nga {w.kapaciteti}</Badge> : <Badge tone="red">Lënda është plot</Badge>) },
        { key: "actions", label: "", value: () => "", right: true, render: (w) => (
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy || !w.vende_te_lira} onClick={() => act(() => api.post(`/admin/waiting-list/${w.id}/approve`), "Studenti u regjistrua në lëndë")} className="btn-primary btn-small">Prano</button>
            <button type="button" disabled={busy} onClick={() => reject(w)} className="btn-danger btn-small">Refuzo</button>
          </div>
        ) },
      ]} />
    </Page>
  );
}

export default AdminWaitingList;
