import React from "react";

const W = 640; const H = 260; const L = 36; const B = 40; const T = 24;

// Vijë për një seri me vlera 0-100. data: [{ label, short, value }]
function LineChart({ data, unit = "pikë" }) {
  const x = (i) => (data.length === 1 ? (L + W) / 2 : L + 20 + (i * (W - L - 50)) / (data.length - 1));
  const y = (v) => T + ((100 - v) / 100) * (H - T - B);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={data.map((d) => `${d.label}: ${d.value} ${unit}`).join("; ")}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W} y1={y(v)} y2={y(v)} className={v === 50 ? "stroke-red-600" : "stroke-slate-200"} strokeDasharray={v === 50 ? "5 4" : undefined} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-slate-600 text-[12px]">{v}</text>
          </g>
        ))}
        <polyline points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ")} fill="none" strokeWidth="2.5" strokeLinejoin="round" className="stroke-blue-600" />
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(d.value)} r="5" strokeWidth="2" className="fill-blue-600 stroke-white"><title>{`${d.label}: ${d.value} ${unit}`}</title></circle>
            <text x={x(i)} y={y(d.value) - 11} textAnchor="middle" className="fill-slate-800 text-[12px] font-medium">{d.value}</text>
            <text x={x(i)} y={H - 18} textAnchor="middle" className="fill-slate-800 text-[12px]">{d.short}</text>
            <text x={x(i)} y={H - 3} textAnchor="middle" className="fill-slate-600 text-[11px]">{d.date}</text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-sm text-slate-600">Vija e kuqe me ndërprerje është kufiri i kalimit, 50 pikë.</figcaption>
    </figure>
  );
}

export default LineChart;
