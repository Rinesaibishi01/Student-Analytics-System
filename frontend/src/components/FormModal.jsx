import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import FormFields from "./FormFields";
import { initialValues } from "../format";
import { errorMessage } from "../api";

function FormModal({ title, fields, note, initial, submitLabel = "Ruaj", onSubmit, onClose, children }) {
  const dialog = useRef(null);
  const [values, setValues] = useState(() => initialValues(fields, initial));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { dialog.current.showModal(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(values);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };
  return (
    <dialog ref={dialog} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title} className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-md p-0 text-slate-800 shadow-xl backdrop:bg-slate-900/40">
      <form onSubmit={submit}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Mbyll" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-200"><X size={18} /></button>
        </div>
        <div className="px-5 py-5">
          {children}
          <FormFields fields={fields} values={values} onChange={(name, v) => setValues((old) => ({ ...old, [name]: v }))} className="sm:grid-cols-2" />
          {note && <p className="mt-3 text-sm text-slate-600">{note}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button type="button" onClick={onClose} className="btn-secondary">Anulo</button>
          <button type="submit" disabled={saving} className="btn-primary">{saving ? "Duke ruajtur..." : submitLabel}</button>
        </div>
      </form>
    </dialog>
  );
}

export default FormModal;
