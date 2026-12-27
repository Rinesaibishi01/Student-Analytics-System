import React, { useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import { KeyRound, Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import StudentSidebar from "./StudentSidebar";
import TeacherSidebar from "./TeacherSidebar";
import FormModal from "./FormModal";
import api from "../api";
import { success } from "../notify";

const SIDEBARS = { admin: Sidebar, student: StudentSidebar, professor: TeacherSidebar };
const ROLES = { admin: "Administrator", student: "Student", professor: "Profesor" };

// Korniza e përbashkët: menyja, shiriti lart dhe faqja.
// Kontrolli i rolit këtu është vetëm për pamjen; mbrojtja e vërtetë bëhet në server.
function Layout({ role }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState(false);
  if (!localStorage.getItem("token") || localStorage.getItem("role") !== role) return <Navigate to="/" replace />;
  const menu = React.createElement(SIDEBARS[role], { onNavigate: () => setOpen(false), onLogout: () => { localStorage.clear(); navigate("/"); } });

  return (
    <div className="min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 lg:visible lg:translate-x-0 ${open ? "" : "invisible -translate-x-full"}`}>{menu}</aside>
      <div className="lg:pl-64">
        <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-8">
          <button type="button" onClick={() => setOpen(true)} aria-label="Hap menynë" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button>
          <p className="hidden text-sm text-slate-600 md:block">Sistemi për Menaxhimin dhe Analizimin e Notave të Studentëve</p>
          <div className="ml-auto flex items-center gap-1">
            <p className="mr-2 text-sm">Mirë se erdhe, <span className="font-semibold text-slate-900">{localStorage.getItem("userName")}</span> <span className="text-slate-600">({ROLES[role]})</span></p>
            <button type="button" onClick={() => setPassword(true)} title="Ndrysho fjalëkalimin" aria-label="Ndrysho fjalëkalimin" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><KeyRound size={18} /></button>
          </div>
        </div>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8"><Outlet /></main>
      </div>
      {password && (
        <FormModal title="Ndrysho fjalëkalimin" onClose={() => setPassword(false)}
          fields={[{ name: "current", label: "Fjalëkalimi aktual", type: "password", required: true, autoComplete: "current-password" }, { name: "password", label: "Fjalëkalimi i ri (së paku 8 karaktere)", type: "password", required: true, minLength: 8, autoComplete: "new-password" }]}
          onSubmit={async (v) => { await api.put("/auth/password", v); setPassword(false); success("Fjalëkalimi u ndryshua"); }} />
      )}
    </div>
  );
}

export default Layout;
