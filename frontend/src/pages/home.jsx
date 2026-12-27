import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { GraduationCap, Lock, LogIn, Mail, UserRound } from "lucide-react";
import api, { errorMessage } from "../api";
import { EMAIL_NOTE } from "../format";

const HOME = { admin: "/dashboard-admin", professor: "/teacher-dashboard", student: "/student-dashboard" };
const EMPTY = { firstname: "", lastname: "", email: "", password: "" };

// Hyrja në sistem: kyçja, ose hapja e llogarisë së studentit
function Home() {
  const navigate = useNavigate();
  const [register, setRegister] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const role = localStorage.getItem("role");
  if (localStorage.getItem("token") && HOME[role]) return <Navigate to={HOME[role]} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (register) {
        const { firstname, lastname, password } = values;
        const { data } = await api.post("/auth/register", { firstname, lastname, password });
        setRegister(false);
        setValues({ ...EMPTY, email: data.email });
        setNotice(`Llogaria u krijua. Email-i yt për kyçje është ${data.email}`);
      } else {
        const { data } = await api.post("/auth/login", { email: values.email, password: values.password });
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.user.role);
        localStorage.setItem("userName", `${data.user.firstname} ${data.user.lastname}`);
        navigate(HOME[data.user.role]);
        return;
      }
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };
  const field = (name, label, icon, props) => (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <span className="mt-1 flex">
        <span className="flex items-center rounded-l-md border border-r-0 border-slate-300 bg-slate-100 px-3 text-slate-700">{React.createElement(icon, { size: 16, "aria-hidden": true })}</span>
        <input required name={name} value={values[name]} onChange={(e) => setValues({ ...values, [name]: e.target.value })} className="input rounded-l-none" {...props} />
      </span>
    </label>
  );

  return (
    <main className="role-admin flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <GraduationCap size={52} className="mx-auto text-indigo-600" aria-hidden="true" />
          <h1 className="mt-2 text-balance text-xl font-semibold text-slate-900">Menaxhimi dhe Analizimi i Notave të Studentëve</h1>
          <p className="mt-1 text-sm text-slate-600">{register ? "Hap llogari studenti" : "Kyçu në llogarinë tënde"}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {notice && <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}
          {register && <>{field("firstname", "Emri", UserRound, { autoComplete: "given-name" })}{field("lastname", "Mbiemri", UserRound, { autoComplete: "family-name" })}</>}
          {register ? <p className="text-sm text-slate-600">{EMAIL_NOTE}</p> : field("email", "Email", Mail, { type: "email", autoComplete: "username" })}
          {field("password", register ? "Fjalëkalimi (së paku 8 karaktere)" : "Fjalëkalimi", Lock, { type: "password", minLength: register ? 8 : undefined, autoComplete: register ? "new-password" : "current-password" })}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full"><LogIn size={16} aria-hidden="true" />{busy ? "Prit pak..." : register ? "Krijo llogarinë" : "Kyçu"}</button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          {register ? "Ke llogari?" : "Je student i ri?"}{" "}
          <button type="button" onClick={() => { setRegister(!register); setError(""); setNotice(""); }} className="font-medium text-blue-700 underline">{register ? "Kyçu" : "Hap llogari"}</button>
        </p>
        {/* Vetëm gjatë zhvillimit; në versionin e publikuar nuk shfaqet */}
        {import.meta.env.DEV && !register && (
          <div className="mt-4 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
            <p className="mb-2">Llogari demo (plotëson vetëm email-in)</p>
            <div className="flex justify-center gap-2">
              {[["Admin", "admin"], ["Profesor", "arta.berisha"], ["Student", "valon.rexhepi"]].map(([label, user]) => (
                <button key={user} type="button" onClick={() => setValues({ ...values, email: `${user}@studentix.net` })} className="btn-secondary btn-small">{label}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default Home;
