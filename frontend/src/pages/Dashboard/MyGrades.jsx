import React from "react";
import AssessmentTable from "../../components/AssessmentTable";
import { Page } from "../../components/ui";
import useData from "../../useData";

function MyGrades() {
  const { data, error, loading } = useData("/student/grades", []);
  return (
    <Page title="Notat e mia" error={error}>
      <AssessmentTable title="Të gjitha notat" rows={data} loading={loading} exportName="notat-e-mia" hide={["name"]} filters={[{ key: "emertimi", label: "Të gjitha lëndët" }, { key: "lloji", label: "Të gjitha llojet" }]} />
    </Page>
  );
}

export default MyGrades;
