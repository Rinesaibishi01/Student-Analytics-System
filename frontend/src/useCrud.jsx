import React, { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import FormCard from "./components/FormCard";
import FormModal from "./components/FormModal";
import api, { errorMessage } from "./api";
import { confirmAction, failure, notice, showPassword, success } from "./notify";

// Shto, ndrysho dhe fshi: e njëjta sjellje për të gjitha faqet e menaxhimit
export default function useCrud({ url, fields, note, noun, newNoun = noun.replace(/in$/, ""), name, reload }) {
  const [editing, setEditing] = useState(null);

  const create = async (values) => {
    const { data } = await api.post(url, values);
    reload();
    if (data.temporaryPassword) showPassword(data.email, data.temporaryPassword);
    else success("U shtua me sukses");
  };
  const update = async (values) => {
    const { data } = await api.put(`${url}/${editing.id}`, values);
    setEditing(null);
    reload();
    if (data.emailChanged) notice("U ruajt me sukses", `Emri ndryshoi, prandaj email-i i ri për kyçje është ${data.email}`);
    else success("U ruajt me sukses");
  };
  const remove = async (row) => {
    if (!await confirmAction(`Ta fshij: ${name(row)}?`, "Ky veprim nuk mund të kthehet.")) return;
    try {
      await api.delete(`${url}/${row.id}`);
      success("U fshi me sukses");
    } catch (err) {
      failure(errorMessage(err));
    }
    reload();
  };

  return {
    form: <FormCard title={`Shto ${newNoun}`} fields={fields} note={note} submitLabel={`Shto ${newNoun}`} onSubmit={create} />,
    modal: editing && <FormModal title={`Ndrysho ${noun}`} fields={fields} note={note} initial={editing} onSubmit={update} onClose={() => setEditing(null)} />,
    actions: {
      key: "actions", label: "", value: () => "", right: true,
      render: (row) => (
        <div className="flex justify-end gap-1">
          <button type="button" onClick={() => setEditing(row)} aria-label={`Ndrysho ${name(row)}`} className="btn-edit btn-small"><Pencil size={14} aria-hidden="true" />Ndrysho</button>
          <button type="button" onClick={() => remove(row)} aria-label={`Fshi ${name(row)}`} className="btn-danger btn-small"><Trash2 size={14} aria-hidden="true" />Fshi</button>
        </div>
      ),
    },
  };
}
