import React from "react";
import { BarChart3, BookOpen, Building2, CalendarDays, CalendarPlus, Clock, Database, GraduationCap, LayoutDashboard, ListChecks, TrendingUp, UserCog, Users } from "lucide-react";
import SidebarBase from "./SidebarBase";

const groups = [
  { items: [["Dashboard", "/dashboard-admin", LayoutDashboard], ["Përdoruesit", "/users", UserCog], ["Studentët", "/students", GraduationCap], ["Profesorët", "/teachers", Users], ["Lëndët", "/courses", BookOpen]] },
  { title: "Notat dhe analiza", items: [["Notat", "/grades", ListChecks], ["Raportet", "/analytics", BarChart3], ["Parashikimet", "/predictions", TrendingUp], ["Importi (ETL)", "/import", Database]] },
  { title: "Organizimi", items: [["Lista e Pritjes", "/waiting-list", Clock], ["Semestrat", "/semesters", CalendarDays], ["Departamentet", "/departments", Building2], ["Orari", "/add-schedule", CalendarPlus]] },
];

const Sidebar = (props) => <SidebarBase role="admin" panel="Paneli i administratorit" icon={GraduationCap} groups={groups} {...props} />;
export default Sidebar;
