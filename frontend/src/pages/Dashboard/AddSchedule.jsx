import React, { useState } from "react";
import { Plus } from "lucide-react";
import FormModal from "../../components/FormModal";
import WeekSchedule from "../../components/WeekSchedule";
import { Page } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { confirmAction, failure, success } from "../../notify";
import { DAYS } from "../../format";

function AddSchedule() {
  const { data, error, loading, reload } = useData("/admin/schedules", []);
  const { data: courses } = useData("/courses", []);
  const [open, setOpen] = useState(false);
  const remove = async (row) => {
    if (!await confirmAction(`Ta fshij orarin e lëndës ${row.emertimi}?`, `${row.dita}, ${row.ora_fillimit}–${row.ora_mbarimit}`)) return;
    try {
      await api.delete(`/admin/schedules/${row.id}`);
      success("Orari u fshi");
    } catch (err) {
      failure(errorMessage(err));
    }
    reload();
  };
  return (
    <Page title="Orari" subtitle="Sistemi nuk lejon dy ligjërata në të njëjtën sallë ose me të njëjtin profesor në të njëjtën kohë." error={error} actions={<button type="button" onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} aria-hidden="true" />Shto orar</button>}>
      <WeekSchedule rows={data} loading={loading} onDelete={remove} />
      {open && <FormModal title="Shto orar" onClose={() => setOpen(false)} fields={[
        { name: "course_id", label: "Lënda", required: true, full: true, options: courses.map((c) => [c.id, `${c.kodi} · ${c.emertimi}`]) },
        { name: "dita", label: "Dita", required: true, options: DAYS.map((d) => [d, d]) }, { name: "salla", label: "Salla", required: true, placeholder: "p.sh. Salla 101" },
        { name: "ora_fillimit", label: "Fillon", type: "time", required: true }, { name: "ora_mbarimit", label: "Mbaron", type: "time", required: true },
      ]} onSubmit={async (v) => { await api.post("/admin/schedules", v); setOpen(false); reload(); success("Orari u shtua"); }} />}
    </Page>
  );
}

export default AddSchedule;
