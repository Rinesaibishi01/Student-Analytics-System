import React from "react";
import { X } from "lucide-react";
import { DAYS } from "../format";

// Orari javor, një kolonë për çdo ditë
function WeekSchedule({ rows, loading, onDelete }) {
  if (!rows.length) return <p className="card px-4 py-10 text-center text-sm text-slate-600">{loading ? "Duke u ngarkuar..." : "Nuk ka orar të caktuar."}</p>;
  return (
    <div className="card overflow-x-auto">
      <div className="grid min-w-[56rem] grid-cols-5 divide-x divide-slate-200">
        {DAYS.map((day) => (
          <section key={day}>
            <h2 className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">{day}</h2>
            <ul className="min-h-40 space-y-2 p-3">
              {rows.filter((r) => r.dita === day).map((r) => (
                <li key={r.id} className="relative rounded-lg bg-blue-50 p-3 text-sm">
                  <p className="font-medium tabular-nums text-blue-800">{r.ora_fillimit}–{r.ora_mbarimit}</p>
                  <p className="mt-0.5 font-medium text-slate-900">{r.emertimi}</p>
                  <p className="text-slate-600">{r.salla}{r.profesori ? ` · ${r.profesori}` : ""}</p>
                  {onDelete && <button type="button" onClick={() => onDelete(r)} aria-label={`Fshi ${r.emertimi}, ${day}`} className="absolute right-1.5 top-1.5 rounded p-1 text-slate-500 hover:bg-white hover:text-red-700"><X size={14} /></button>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export default WeekSchedule;
