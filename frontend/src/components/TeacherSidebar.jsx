import React from "react";
import { BookOpen, CalendarDays, LayoutDashboard, Megaphone, PencilLine, Presentation, Users } from "lucide-react";
import SidebarBase from "./SidebarBase";

const groups = [{ items: [
  ["Dashboard", "/teacher-dashboard", LayoutDashboard], ["Studentët e mi", "/EnrolledStudents", Users], ["Menaxho notat", "/manage-grades", PencilLine],
  ["Lëndët e mia", "/teacher-courses", BookOpen], ["Orari", "/professor-schedule", CalendarDays], ["Njoftimet", "/create-announcement", Megaphone],
] }];

const TeacherSidebar = (props) => <SidebarBase role="professor" panel="Paneli i profesorit" icon={Presentation} groups={groups} {...props} />;
export default TeacherSidebar;
