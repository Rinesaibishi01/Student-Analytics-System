import React from "react";
import Table from "../../components/Table";
import { Badge, Page, Seats } from "../../components/ui";
import api, { errorMessage } from "../../api";
import useData from "../../useData";
import { failure, success } from "../../notify";

function RegisterCourse() {
  const { data, error, loading } = useData("/courses", []);
  const mine = useData("/student/courses", []);
  const requests = useData("/student/requests", []);
  const enrolled = new Set(mine.data.map((c) => c.course_id));
  const pending = new Set(requests.data.map((r) => r.course_id));
  const ask = async (c) => {
    try {
      await api.post("/student/requests", { course_id: c.id });
      success("Kërkesa u dërgua te administratori");
    } catch (err) {
      failure(errorMessage(err));
    }
    requests.reload();
  };
  const action = (c) => {
    if (enrolled.has(c.id)) return <Badge tone="green">I regjistruar</Badge>;
    if (pending.has(c.id)) return <Badge tone="amber">Në pritje të miratimit</Badge>;
    return <button type="button" onClick={() => ask(c)} className="btn-primary btn-small">{c.te_regjistruar >= c.kapaciteti ? "Hyr në listën e pritjes" : "Kërko regjistrimin"}</button>;
  };
  return (
    <Page title="Regjistro lëndë" subtitle="Kërkesa shqyrtohet nga administratori. Lënda shfaqet te Dashboard pasi të miratohet." error={error}>
      <Table rows={data} loading={loading || mine.loading || requests.loading} search="Kërko lëndën ose profesorin" pageSize={12} columns={[
        { key: "kodi", label: "Kodi" }, { key: "emertimi", label: "Lënda", render: (c) => <span className="font-medium text-slate-900">{c.emertimi}</span> }, { key: "profesori", label: "Profesori" }, { key: "kredite", label: "ECTS", right: true },
        { key: "vendet", label: "Vendet", value: () => "", render: (c) => <Seats taken={c.te_regjistruar} capacity={c.kapaciteti} /> },
        { key: "actions", label: "", value: () => "", right: true, render: action },
      ]} />
    </Page>
  );
}

export default RegisterCourse;
