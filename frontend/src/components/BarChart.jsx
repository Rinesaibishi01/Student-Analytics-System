import React from "react";

// Shtylla për një seri, me vlerën mbi çdo shtyllë dhe tabelë për lexuesit e ekranit
function BarChart({ data, unit, height = 200 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure>
      <div className="flex items-end gap-2 border-b border-slate-300" style={{ height }} aria-hidden="true">
        {data.map((d) => (
          <div key={d.label} title={`${d.label}: ${d.value} ${unit}`} className="group flex h-full flex-1 flex-col items-center justify-end">
            <span className="mb-1 text-xs tabular-nums text-slate-600">{d.value}</span>
            <div className="w-full max-w-10 rounded-t bg-blue-600 group-hover:bg-blue-800" style={{ height: `${(d.value / max) * 85}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2" aria-hidden="true">
        {data.map((d) => <span key={d.label} className="flex-1 text-center text-xs text-slate-600">{d.short}</span>)}
      </div>
      <table className="sr-only"><tbody>{data.map((d) => <tr key={d.label}><th>{d.label}</th><td>{d.value} {unit}</td></tr>)}</tbody></table>
    </figure>
  );
}

export default BarChart;
