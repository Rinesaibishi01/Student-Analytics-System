import React from "react";
import Table from "../../components/Table";
import { Badge, Page } from "../../components/ui";
import useData from "../../useData";
import { decimal, percent } from "../../format";

const Section = ({ title, text, children }) => (
  <section className="mb-8"><h2 className="text-lg font-semibold text-slate-900">{title}</h2><p className="mb-3 mt-1 max-w-3xl text-sm text-slate-600">{text}</p>{children}</section>
);

function Predictions() {
  const { data, error, loading } = useData("/admin/analytics/models", null);
  if (!data) return <Page title="Parashikimet" error={error}>{loading && <p className="text-sm text-slate-600">Duke llogaritur modelet...</p>}</Page>;
  const { forecast: f, risk: r, associations } = data;
  return (
    <Page title="Parashikimet" subtitle="Modele të trajnuara mbi të dhëna sintetike. Janë ndihmë për planifikim, jo vendim për studentin.">
      {f ? (
        <Section title={`Kërkesa për lëndë: ${f.next_term}`} text={`Regresion linear. Kur u provua në ${f.metrics.test_term}, gaboi mesatarisht ${decimal(f.metrics.mae_model, 1)} studentë për lëndë. Nëse përsëritet thjesht numri i një viti më parë, gabimi është ${decimal(f.metrics.mae_baseline, 1)}.`}>
          <Table pageSize={12} rows={f.items.map((i) => ({ ...i, id: i.course_code }))} columns={[
            { key: "course_code", label: "Kodi" }, { key: "course_name", label: "Lënda" }, { key: "last_enrolled", label: "Semestri i fundit", right: true }, { key: "predicted", label: "Parashikimi", right: true }, { key: "capacity", label: "Kapaciteti", right: true },
            { key: "over", label: "Vlerësimi", value: (i) => (i.over_capacity ? "Mbi kapacitet" : "Mjafton"), render: (i) => (i.over_capacity ? <Badge tone="amber">Mbi kapacitet</Badge> : <Badge>Mjafton</Badge>) },
          ]} />
        </Section>
      ) : <Section title="Kërkesa për lëndë" text="Nuk ka histori të mjaftueshme. Ekzekuto importin e të dhënave." />}
      {r ? (
        <Section title="Studentët me rrezik mosplotësimi" text={`Regresion logjistik, i provuar në ${r.metrics.test_term} me ${r.metrics.test_samples} regjistrime. AUC ${decimal(r.metrics.auc)}; gjen ${percent(r.metrics.recall)} të rasteve, por vetëm ${percent(r.metrics.precision)} e sinjaleve janë të sakta. Saktësia ${percent(r.metrics.accuracy)}, ndërsa supozimi "të gjithë kalojnë" jep ${percent(r.metrics.accuracy_baseline)}.`}>
          <Table rows={r.items.map((i, k) => ({ ...i, id: k }))} columns={[
            { key: "student_no", label: "Studenti" }, { key: "course_name", label: "Lënda" }, { key: "risk", label: "Rreziku i llogaritur", right: true, render: (i) => percent(i.risk) }, { key: "grade", label: "Nota reale", right: true },
          ]} />
        </Section>
      ) : <Section title="Studentët me rrezik mosplotësimi" text="Nuk ka të dhëna të mjaftueshme." />}
      <Section title="Lëndë që zgjidhen bashkë" text="Rregulla asociimi (data mining). Lift mbi 1 do të thotë se lëndët zgjidhen bashkë më shpesh se rastësisht.">
        <Table rows={associations.map((a, k) => ({ ...a, id: k }))} columns={[
          { key: "course_a", label: "Kush merr" }, { key: "course_b", label: "merr edhe" }, { key: "support", label: "Support", right: true, render: (a) => percent(a.support) }, { key: "confidence", label: "Confidence", right: true, render: (a) => percent(a.confidence) }, { key: "lift", label: "Lift", right: true, render: (a) => decimal(a.lift) },
        ]} />
      </Section>
    </Page>
  );
}

export default Predictions;
