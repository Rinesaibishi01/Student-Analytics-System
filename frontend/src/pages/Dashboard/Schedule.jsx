import React from "react";
import WeekSchedule from "../../components/WeekSchedule";
import { Page } from "../../components/ui";
import useData from "../../useData";

function Schedule() {
  const { data, error, loading } = useData("/student/schedule", []);
  return <Page title="Orari" subtitle="Orari javor i lëndëve në vijim" error={error}><WeekSchedule rows={data} loading={loading} /></Page>;
}

export default Schedule;
