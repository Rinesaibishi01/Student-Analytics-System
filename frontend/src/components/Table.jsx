import React, { useState } from "react";
import { Download, Search } from "lucide-react";

// Vlerat që nisin me = + - @ do të lexoheshin si formula në Excel
const csvCell = (v) => {
  const text = String(v ?? "");
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

/*
  columns: [{ key, label, render?, value?, right? }]
  filters: [{ key, label, options? }]   exportName: aktivizon shkarkimin CSV
*/
function Table({ title, columns, rows, loading, search, filters = [], exportName, pageSize = 10, empty = "Nuk ka të dhëna." }) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState({});
  const [page, setPage] = useState(0);
  const value = (row, c) => (c.value ? c.value(row) : row[c.key]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = rows.filter((row) => {
    const text = columns.map((c) => value(row, c)).join(" ").toLowerCase();
    return words.every((w) => text.includes(w)) && filters.every((f) => !chosen[f.key] || String(row[f.key]) === chosen[f.key]);
  });
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages - 1);
  const shown = visible.slice(current * pageSize, (current + 1) * pageSize);

  const download = () => {
    const data = columns.filter((c) => c.label);
    const text = [data.map((c) => csvCell(c.label)), ...visible.map((r) => data.map((c) => csvCell(value(r, c))))].map((r) => r.join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\ufeff${text}`], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `${exportName}.csv` }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="card overflow-hidden">
      {title && <h2 className="border-b border-slate-300 bg-slate-50 px-4 py-2.5 font-semibold text-slate-900">{title}</h2>}
      {(search || filters.length > 0 || exportName) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          {search && (
            <label className="relative min-w-60 flex-1">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-500" aria-hidden="true" />
              <input type="search" aria-label="Kërko" placeholder={search} value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} className="input pl-9" />
            </label>
          )}
          {filters.map((f) => (
            <select key={f.key} aria-label={f.label} value={chosen[f.key] || ""} onChange={(e) => { setChosen({ ...chosen, [f.key]: e.target.value }); setPage(0); }} className="input w-auto">
              <option value="">{f.label}</option>
              {[...new Set(rows.map((r) => r[f.key]).filter((v) => v !== null && v !== undefined))].sort().map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          ))}
          {exportName && <button type="button" onClick={download} disabled={!visible.length} className="btn-secondary"><Download size={16} aria-hidden="true" />Shkarko CSV</button>}
        </div>
      )}
      <div className="relative overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b-2 border-slate-300 text-slate-900">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-2.5 font-semibold ${c.right ? "text-right" : ""}`}>{c.label || <span className="sr-only">Veprimet</span>}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {shown.map((row, i) => (
              <tr key={row.id ?? i} className="odd:bg-slate-50 hover:bg-blue-50">
                {columns.map((c) => <td key={c.key} className={`px-4 py-2 align-middle ${c.right ? "text-right tabular-nums" : ""}`}>{c.render ? c.render(row) : (row[c.key] ?? "–")}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="px-4 py-10 text-center text-sm text-slate-600">{loading ? "Duke u ngarkuar..." : rows.length ? "Asnjë rresht nuk përputhet me kërkimin." : empty}</p>}
      {visible.length > pageSize && (
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
          <span>{current * pageSize + 1}–{current * pageSize + shown.length} nga {visible.length}</span>
          <div className="flex gap-2">
            <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)} className="btn-secondary btn-small">E mëparshme</button>
            <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="btn-secondary btn-small">Tjetra</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default Table;
