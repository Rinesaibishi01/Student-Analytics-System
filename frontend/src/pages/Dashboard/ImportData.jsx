import React, { useState } from "react";
import { Play, Upload } from "lucide-react";
import Table from "../../components/Table";
import { Card, Page } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { failure, success } from "../../notify";
import { dateTime } from "../../format";

const COLUMNS = "student_no, program, study_year, course_code, course_name, credits, capacity, academic_year, season, enrolled_at, grade";

function ImportData() {
  const { data: runs, error, loading, reload } = useData("/admin/etl/runs", []);
  const [busy, setBusy] = useState(false);
  const [rejects, setRejects] = useState(null);

  const run = async (request) => {
    setBusy(true);
    try {
      const { data } = await request();
      success(`${data.rows_valid} rreshta të vlefshëm`);
      setRejects(null);
      await reload();
    } catch (err) {
      failure(errorMessage(err));
    }
    setBusy(false);
  };
  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    run(() => api.post("/admin/etl/upload", text, { headers: { "Content-Type": "text/csv" } }));
  };
  const showRejects = async (r) => {
    try {
      setRejects({ run: r, ...(await api.get(`/admin/etl/runs/${r.id}/rejects`)).data });
    } catch (err) {
      failure(errorMessage(err));
    }
  };

  return (
    <Page title="Importi i të dhënave (ETL)" subtitle="Lexon CSV-në dhe regjistrimet e sistemit, i pastron dhe i përditëson raportet." error={error} actions={(
      <>
        <label className={`btn-secondary focus-within:outline-2 focus-within:outline-blue-600 ${busy ? "opacity-50" : "cursor-pointer"}`}><Upload size={16} aria-hidden="true" />Ngarko CSV<input type="file" accept=".csv,text/csv" disabled={busy} onChange={upload} className="sr-only" /></label>
        <button type="button" disabled={busy} onClick={() => run(() => api.post("/admin/etl/run"))} className="btn-primary"><Play size={16} aria-hidden="true" />{busy ? "Duke përpunuar..." : "Ekzekuto ETL"}</button>
      </>
    )}>
      <Table rows={runs} loading={loading} empty="Ende nuk është ekzekutuar asnjë import." columns={[
        { key: "started_at", label: "Koha", render: (r) => dateTime(r.started_at) }, { key: "source_name", label: "Burimi" }, { key: "rows_read", label: "Të lexuara", right: true }, { key: "rows_valid", label: "Të vlefshme", right: true },
        { key: "rows_duplicate", label: "Dublikatë", right: true }, { key: "rows_from_db", label: "Nga sistemi", right: true }, { key: "duration_ms", label: "Koha (ms)", right: true },
        { key: "rows_rejected", label: "Të refuzuara", right: true, render: (r) => (r.rows_rejected ? <button type="button" onClick={() => showRejects(r)} className="font-medium text-blue-700 underline">{r.rows_rejected}, shiko arsyet</button> : 0) },
      ]} />
      {rejects && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
          <Card title="Arsyet e refuzimit" note={`${rejects.run.source_name}, ${dateTime(rejects.run.started_at)}`}>
            <ul className="divide-y divide-slate-200 text-sm">{rejects.reasons.map((x) => <li key={x.reason} className="flex justify-between py-2"><span>{x.reason}</span><span className="tabular-nums">{x.total}</span></li>)}</ul>
          </Card>
          <Table rows={rejects.rows} columns={[{ key: "line_no", label: "Rreshti në skedar", right: true }, { key: "reason", label: "Arsyeja" }]} />
        </div>
      )}
      <Card className="mt-6" title="Formati i skedarit" note="Rreshti i parë duhet t'i ketë këto kolona; madhësia deri në 5 MB."><code className="break-words text-sm text-slate-700">{COLUMNS}</code></Card>
    </Page>
  );
}

export default ImportData;
