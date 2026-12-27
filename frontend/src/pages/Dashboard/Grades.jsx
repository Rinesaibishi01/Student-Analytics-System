import React from "react";
import AssessmentTable from "../../components/AssessmentTable";
import { Page } from "../../components/ui";
import useData from "../../useData";

function Grades() {
  const { data, error, loading } = useData("/admin/grades", []);
  return (
    <Page title="Notat" subtitle="Të gjitha vlerësimet. Notat i vendos dhe i fshin vetëm profesori i lëndës." error={error}>
      <AssessmentTable title="Të gjitha notat" rows={data} loading={loading} search="Kërko studentin ose profesorin" exportName="notat" filters={[{ key: "emertimi", label: "Të gjitha lëndët" }, { key: "lloji", label: "Të gjitha llojet" }]} hide={["komenti"]} />
    </Page>
  );
}

export default Grades;
