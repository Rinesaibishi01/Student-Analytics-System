import React, { useState } from "react";
import { Plus } from "lucide-react";
import Announcements from "../../components/Announcements";
import FormModal from "../../components/FormModal";
import { Page } from "../../components/ui";
import api from "../../api";
import useData from "../../useData";
import { success } from "../../notify";

function CreateAnnouncement() {
  const { data, error, loading, reload } = useData("/professor/announcements", []);
  const { data: courses } = useData("/professor/courses", []);
  const [open, setOpen] = useState(false);
  return (
    <Page title="Njoftimet" subtitle="Njoftimi u shfaqet vetëm studentëve të lëndës së zgjedhur." error={error} actions={<button type="button" onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} aria-hidden="true" />Njoftim i ri</button>}>
      <Announcements rows={data} loading={loading} />
      {open && <FormModal title="Njoftim i ri" submitLabel="Publiko" onClose={() => setOpen(false)} fields={[
        { name: "course_id", label: "Lënda", required: true, full: true, options: courses.map((c) => [c.id, c.emertimi]) }, { name: "titulli", label: "Titulli", required: true, maxLength: 150, full: true }, { name: "permbajtja", label: "Përmbajtja", type: "textarea", required: true, full: true },
      ]} onSubmit={async (v) => { await api.post("/professor/announcements", v); setOpen(false); reload(); success("Njoftimi u publikua"); }} />}
    </Page>
  );
}

export default CreateAnnouncement;
