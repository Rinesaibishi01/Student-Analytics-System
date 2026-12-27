import React from "react";
import { BookOpen, CalendarDays, GraduationCap, LayoutDashboard, ListChecks, Megaphone, TrendingUp } from "lucide-react";
import SidebarBase from "./SidebarBase";

const groups = [{ items: [
  ["Dashboard", "/student-dashboard", LayoutDashboard], ["Notat e mia", "/my-grades", ListChecks], ["Performanca", "/performance", TrendingUp],
  ["Regjistro lëndë", "/register-course", BookOpen], ["Orari", "/schedule", CalendarDays], ["Njoftimet", "/messages", Megaphone],
] }];

const StudentSidebar = (props) => <SidebarBase role="student" panel="Paneli i studentit" icon={GraduationCap} groups={groups} {...props} />;
export default StudentSidebar;
