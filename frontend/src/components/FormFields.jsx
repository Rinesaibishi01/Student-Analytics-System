import React from "react";

/* fields: [{ name, label, type?, options?: [[vlera, teksti]], full?, ...atributet e input-it }] */
const FormFields = ({ fields, values, onChange, className }) => (
  <div className={`grid gap-4 ${className}`}>
    {fields.map(({ name, label, type = "text", options, full, ...rest }) => {
      const { initial, ...attrs } = rest;
      const props = { ...attrs, name, className: "input mt-1", value: values[name] ?? initial, onChange: (e) => onChange(name, e.target.value) };
      return (
        <label key={name} className={`text-sm font-medium text-slate-700 ${full ? "col-span-full" : ""}`}>
          {label}
          {options ? <select {...props}><option value="">Zgjidh</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            : type === "textarea" ? <textarea rows={3} {...props} /> : <input type={type} {...props} />}
        </label>
      );
    })}
  </div>
);

export default FormFields;
