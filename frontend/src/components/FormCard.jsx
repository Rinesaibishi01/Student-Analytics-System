import React, { useState } from "react";
import { Plus } from "lucide-react";
import FormFields from "./FormFields";
import { initialValues } from "../format";
import { Card } from "./ui";
import { errorMessage } from "../api";

// Formular direkt në faqe; pas ruajtjes pastrohet, përveç fushave te "keep"
function FormCard({ title, fields, note, submitLabel, onSubmit, keep = [], columns = "sm:grid-cols-2 lg:grid-cols-3", className = "mb-6" }) {
  const [values, setValues] = useState(() => initialValues(fields));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(values);
      setValues({ ...initialValues(fields), ...Object.fromEntries(keep.map((k) => [k, values[k]])) });
    } catch (err) {
      setError(errorMessage(err));
    }
    setSaving(false);
  };
  return (
    <Card title={title} className={className}>
      <form onSubmit={submit}>
        <FormFields fields={fields} values={values} onChange={(name, v) => setValues((old) => ({ ...old, [name]: v }))} className={columns} />
        {note && <p className="mt-3 text-sm text-slate-600">{note}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={saving} className="btn-primary mt-4"><Plus size={16} aria-hidden="true" />{saving ? "Duke ruajtur..." : submitLabel}</button>
      </form>
    </Card>
  );
}

export default FormCard;
