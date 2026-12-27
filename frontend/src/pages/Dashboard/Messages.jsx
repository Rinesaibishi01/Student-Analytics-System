import React from "react";
import Announcements from "../../components/Announcements";
import { Page } from "../../components/ui";
import useData from "../../useData";

function Messages() {
  const { data, error, loading } = useData("/student/announcements", []);
  return <Page title="Njoftimet" subtitle="Njoftimet nga profesorët e lëndëve të tua" error={error}><Announcements rows={data} loading={loading} /></Page>;
}

export default Messages;
