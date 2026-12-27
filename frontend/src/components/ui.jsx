import React from "react";
import { gradeTone } from "../format";

export const Page = ({ title, subtitle, actions, error, children }) => (
  <>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
    {error && <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    {children}
  </>
);

// Kartelë me kokë gri
export const Card = ({ title, note, actions, className = "", children }) => (
  <section className={`card overflow-hidden ${className}`}>
    {title && (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-slate-50 px-4 py-2.5">
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {note && <p className="text-sm text-slate-600">{note}</p>}
        </div>
        {actions}
      </div>
    )}
    <div className="p-4">{children}</div>
  </section>
);

const COLORS = ["bg-blue-600 text-white", "bg-green-700 text-white", "bg-amber-400 text-slate-900", "bg-cyan-700 text-white"];
// items: [emri, vlera, ikona]
export const Stats = ({ items }) => (
  <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
    {items.map(([label, value, Icon], i) => (
      <div key={label} className={`flex items-start justify-between rounded-md px-4 py-3.5 ${COLORS[i % 4]}`}>
        <div className="flex flex-col-reverse"><dt className="text-sm">{label}</dt><dd className="text-2xl font-semibold tabular-nums">{value}</dd></div>
        {Icon && React.createElement(Icon, { size: 30, "aria-hidden": true, className: "shrink-0" })}
      </div>
    ))}
  </dl>
);

const TONES = {
  blue: "bg-blue-600 text-white", green: "bg-green-700 text-white", amber: "bg-amber-400 text-slate-900",
  red: "bg-red-700 text-white", cyan: "bg-cyan-700 text-white", gray: "bg-slate-600 text-white",
};
export const Badge = ({ tone = "gray", children }) => <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;

export const Points = ({ value, nota }) => (value === null || value === undefined ? <span className="text-slate-600">Pa vlerësime</span> : <Badge tone={gradeTone(nota)}>{String(value).replace(".", ",")} pikë ({nota})</Badge>);
export const Grade = ({ row }) => (row.statusi !== "completed" ? <Badge>Në vijim</Badge> : <Badge tone={gradeTone(row.nota)}>{row.nota >= 6 ? `Nota ${row.nota}` : "Nota 5, nuk kaloi"}</Badge>);

export const Seats = ({ taken, capacity }) => {
  const full = taken >= capacity;
  return (
    <div className="min-w-28">
      <span className="text-sm tabular-nums">{taken} / {capacity}{full && <span className="ml-2 font-medium text-red-700">Plot</span>}</span>
      <div className="mt-1 h-1.5 rounded-full bg-slate-200"><div className={`h-full rounded-full ${full ? "bg-red-600" : "bg-blue-600"}`} style={{ width: `${Math.min(100, (taken / capacity) * 100)}%` }} /></div>
    </div>
  );
};

// Shpërndarja: një shirit për çdo notë
export const Distribution = ({ rows }) => {
  const sum = rows.reduce((n, r) => n + r.total, 0);
  return (
    <ul className="space-y-3">
      {rows.map(({ nota, total }) => {
        const share = sum ? (total / sum) * 100 : 0;
        return (
          <li key={nota} className="text-sm">
            <div className="flex justify-between"><span>Nota {nota}{nota === 5 && " (nuk kalon)"}</span><span className="tabular-nums">{total} ({share.toFixed(1).replace(".", ",")}%)</span></div>
            <div className="mt-1 h-2 rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-600" style={{ width: `${share}%` }} /></div>
          </li>
        );
      })}
    </ul>
  );
};

export const GradingScale = () => (
  <table className="w-full text-sm">
    <tbody className="divide-y divide-slate-200">
      {[["90–100", 10, "Shkëlqyeshëm"], ["80–89", 9, "Shumë mirë"], ["70–79", 8, "Mirë"], ["60–69", 7, "Mjaft mirë"], ["50–59", 6, "Mjaftueshëm"], ["nën 50", 5, "Nuk kalon"]].map(([range, nota, text]) => (
        <tr key={nota}><td className="py-1.5">{range} pikë</td><td><Badge tone={gradeTone(nota)}>{nota}</Badge></td><td>{text}</td></tr>
      ))}
    </tbody>
  </table>
);
