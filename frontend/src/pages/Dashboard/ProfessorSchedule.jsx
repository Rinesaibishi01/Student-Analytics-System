import React from "react";
import WeekSchedule from "../../components/WeekSchedule";
import { Page } from "../../components/ui";
import useData from "../../useData";

function ProfessorSchedule() {
  const { data, error, loading } = useData("/professor/schedule", []);
  return <Page title="Orari" subtitle="Orari javor i ligjëratave" error={error}><WeekSchedule rows={data} loading={loading} /></Page>;
}

export default ProfessorSchedule;
