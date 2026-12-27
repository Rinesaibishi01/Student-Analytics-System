import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/home";
import DashboardAdmin from "./pages/Dashboard/Dashboard-admin";
import Students from "./pages/Dashboard/Students";
import StudentProfile from "./pages/Dashboard/StudentProfile";
import DashboardTeachers from "./pages/Dashboard/DashboardTeachers";
import Courses from "./pages/Dashboard/Courses";
import Semesters from "./pages/Dashboard/Semester";
import AdminDepartments from "./pages/Dashboard/AdminDepartments";
import AddSchedule from "./pages/Dashboard/AddSchedule";
import AdminWaitingList from "./pages/Dashboard/AdminWaitingList";
import Users from "./pages/Dashboard/Users";
import Grades from "./pages/Dashboard/Grades";
import ManageGrades from "./pages/Dashboard/ManageGrades";
import MyGrades from "./pages/Dashboard/MyGrades";
import Performance from "./pages/Dashboard/Performance";
import Analytics from "./pages/Dashboard/Analytics";
import Predictions from "./pages/Dashboard/Predictions";
import ImportData from "./pages/Dashboard/ImportData";
import StudentDashboard from "./pages/Dashboard/StudentDashboard";
import RegisterCourse from "./pages/Dashboard/RegisterCourse";
import Schedule from "./pages/Dashboard/Schedule";
import Messages from "./pages/Dashboard/Messages";
import TeacherDashboard from "./pages/Dashboard/TeacherDashboard";
import LendetMia from "./pages/Dashboard/LendetMia";
import EnrolledStudents from "./pages/Dashboard/EnrolledStudents";
import CreateAnnouncement from "./pages/Dashboard/CreateAnnouncement";
import ProfessorSchedule from "./pages/Dashboard/ProfessorSchedule";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<Layout role="admin" />}>
          <Route path="/dashboard-admin" element={<DashboardAdmin />} />
          <Route path="/users" element={<Users />} />
          <Route path="/grades" element={<Grades />} />
          <Route path="/students" element={<Students />} />
          <Route path="/students/:id" element={<StudentProfile />} />
          <Route path="/teachers" element={<DashboardTeachers />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/semesters" element={<Semesters />} />
          <Route path="/departments" element={<AdminDepartments />} />
          <Route path="/add-schedule" element={<AddSchedule />} />
          <Route path="/waiting-list" element={<AdminWaitingList />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/import" element={<ImportData />} />
        </Route>
        <Route element={<Layout role="student" />}>
          <Route path="/student-dashboard" element={<StudentDashboard />} />
          <Route path="/my-grades" element={<MyGrades />} />
          <Route path="/performance" element={<Performance />} />
          <Route path="/register-course" element={<RegisterCourse />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/messages" element={<Messages />} />
        </Route>
        <Route element={<Layout role="professor" />}>
          <Route path="/teacher-dashboard" element={<TeacherDashboard />} />
          <Route path="/manage-grades" element={<ManageGrades />} />
          <Route path="/teacher-courses" element={<LendetMia />} />
          <Route path="/EnrolledStudents" element={<EnrolledStudents />} />
          <Route path="/professor-schedule" element={<ProfessorSchedule />} />
          <Route path="/create-announcement" element={<CreateAnnouncement />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
