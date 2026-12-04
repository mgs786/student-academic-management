import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./guards/ProtectedRoute";
import PublicRoute from "./guards/PublicRoute";
import Layout from "../components/layouts/Layout";
import LoginPage from "../features/auth/pages/LoginPage";
import DashboardPage from "../features/studentDashboard/pages/DashboardPage";
import MyClassesPage from "../features/classRoster/pages/MyClassesPage";
import ImportPage from "../features/import/pages/ImportPage";
import CourseCatalogPage from "../features/courseCatalog/pages/CourseCatalogPage";
import ClassSearchPage from "../features/classSearch/pages/ClassSearchPage";
import UsersPage from "../features/userSearch/pages/UsersPage";
import EnrollmentPage from "../features/enrollment/pages/EnrollmentPage";
import EnrollmentSection from "../features/enrollment/components/EnrollmentSection";
import EditClassSection from "../features/enrollment/components/EditClassSection";
import WithdrawClassSection from "../features/enrollment/components/WithdrawClassSection";
import AcademicHistoryPage from "../features/academicHistory/pages/academicHistoryPage";
import SchedulePlanningPage from "../features/schedulePlanning/pages/SchedulePlanningPage";
import ClassRosterPage from "../features/classRoster/pages/ClassRosterPage";
import ProgramChangeRequestsPage from "../features/requests/pages/ProgramChangeRequestsPage";
import RegistrationSchedule from "../features/registrationSchedule/pages/RegistrationSchedule";
import DegreeRequirementsPage from "../features/degreeRequirements/pages/DegreeRequirementsPage";
import DeclareProgramPage from "../features/declareProgram/pages/DeclareProgramPage";
import MyProgramChangeRequestsPage from "../features/declareProgram/pages/MyProgramChangeRequestsPage";
import StudentProfilePage from "../features/studentProfile/pages/StudentProfilePage";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes; accessible by unauthenticated users */}
      <Route element={<PublicRoute />}>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Student-specific routes */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route
          path="/dashboard"
          element={
            <Layout>
              <DashboardPage />
            </Layout>
          }
        />

        <Route
          path="/enrollment"
          element={
            <Layout>
              <EnrollmentPage />
            </Layout>
          }
        >
          <Route index element={<EnrollmentSection />} />
          <Route path="edit-class" element={<EditClassSection />} />
          <Route path="withdraw-class" element={<WithdrawClassSection />} />
        </Route>

        <Route
          path="/enrollment/:tab"
          element={
            <Layout>
              <EnrollmentPage />
            </Layout>
          }
        />
        <Route
          path="/schedule-planning"
          element={
            <Layout>
              <SchedulePlanningPage />
            </Layout>
          }
        />
        <Route
          path="/degree-requirements/:tab"
          element={
            <Layout>
              <DegreeRequirementsPage />
            </Layout>
          }
        />
        <Route
          path="/declare-program"
          element={
            <Layout>
              <DeclareProgramPage />
            </Layout>
          }
        />
        <Route
          path="/academic-history"
          element={
            <Layout>
              <AcademicHistoryPage />
            </Layout>
          }
        />
        <Route
          path="/my-program-requests"
          element={
            <Layout>
              <MyProgramChangeRequestsPage />
            </Layout>
          }
        />
      </Route>

      {/* Instructor-specific routes */}
      <Route element={<ProtectedRoute allowedRoles={["instructor"]} />}>
        <Route
          path="/my-classes"
          element={
            <Layout>
              <MyClassesPage />
            </Layout>
          }
        />

        <Route
          path="/my-classes/:classId"
          element={
            <Layout>
              <ClassRosterPage />
            </Layout>
          }
        />
      </Route>
      {/*
      <Route path="/waivers/time-conflict" element={<WaiverTimeConflictPage />} />
      <Route
        path="/incomplete-deadline-change-request"
        element={<IncompleteDeadlineChangeRequestPage />}
      />
      */}

      {/* Registrar-specific routes */}
      <Route element={<ProtectedRoute allowedRoles={["registrar"]} />}>
        <Route
          path="/search/users/:role"
          element={
            <Layout>
              <UsersPage />
            </Layout>
          }
        />

        <Route
          path="/registration-schedule"
          element={
            <Layout>
              <RegistrationSchedule />
            </Layout>
          }
        />

        <Route
          path="/import/:tab"
          element={
            <Layout>
              <ImportPage />
            </Layout>
          }
        />
      </Route>

      {/* Academic advisor-specific routes */}
      <Route element={<ProtectedRoute allowedRoles={["academic_advisor"]} />}>
        <Route
          path="/requests/program-change-requests"
          element={
            <Layout>
              <ProgramChangeRequestsPage />
            </Layout>
          }
        />
        <Route
          path="/search/students"
          element={
            <Layout>
              <UsersPage />
            </Layout>
          }
        />
        {/*
        <Route path="/requests/waivers" element={<WaiverRequestsPage />} />
        */}
      </Route>

      {/* shared student profile route for registrars and advisors */}
      <Route element={<ProtectedRoute allowedRoles={["academic_advisor", "registrar"]} />}>
        <Route path="/students/:studentId" element={<StudentProfilePage />}>
          {/* default tab */}
          <Route index element={<DashboardPage />} />

          <Route path="overview" element={<DashboardPage />} />
          <Route path="degree-requirements/:tab" element={<DegreeRequirementsPage />} />
          <Route path="academic-history" element={<AcademicHistoryPage />} />
        </Route>
      </Route>

      {/* shared authenticated routes */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={["student", "instructor", "academic_advisor", "registrar"]}
          />
        }
      >
        <Route
          path="/course-catalog"
          element={
            <Layout>
              <CourseCatalogPage />
            </Layout>
          }
        />
        <Route
          path="/class-search"
          element={
            <Layout>
              <div className="flex grow overflow-x-auto">
                <ClassSearchPage />
              </div>
            </Layout>
          }
        />
      </Route>

      <Route path="/unauthorized" element={<h1>403 - Forbidden</h1>} />
      <Route path="/404" element={<h1>404 - Page Not Found</h1>} />
      <Route path="*" element={<h1>404 - Page Not Found</h1>} />
    </Routes>
  );
}
