import React from "react";
import Table from "../../components/Table";
import { Page } from "../../components/ui";
import useData from "../../useData";
import useCrud from "../../useCrud";

function AdminDepartments() {
  const { data, error, loading, reload } = useData("/departments", []);
  const crud = useCrud({
    url: "/departments", noun: "departamentin", name: (d) => d.emri_departamentit, reload,
    fields: [{ name: "emri_departamentit", label: "Emri", required: true }, { name: "shkurtesa", label: "Shkurtesa", required: true, maxLength: 10 }],
  });
  return (
    <Page title="Departamentet" error={error}>
      {crud.form}
      <Table title="Të gjitha departamentet" rows={data} loading={loading} columns={[{ key: "emri_departamentit", label: "Departamenti" }, { key: "shkurtesa", label: "Shkurtesa" }, crud.actions]} />
      {crud.modal}
    </Page>
  );
}

export default AdminDepartments;
