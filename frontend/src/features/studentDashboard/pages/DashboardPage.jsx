import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { useContext } from "react";
import StudentInfo from "../components/StudentInfo";
import AuditLog from "../components/AuditLog";
import AcademicCalendar from "../components/AcademicCalendar";
import StudentCourses from "../components/StudentCourses";
import { AuthContext } from "../../../contexts/AuthContext";
import { getStudentDashboard } from "../api/getStudentDashboard";
import RegistrationHolds from "../components/RegistrationHolds";

export default function DashboardPage() {
  const { authUser } = useContext(AuthContext);
  const { studentId } = useParams();

  const { data, isFetching } = useQuery({
    queryKey: ["student-dashboard", authUser.role === "student" ? authUser._id : studentId],
    queryFn: () => getStudentDashboard(authUser.role === "student" ? authUser._id : studentId),
  });

  console.log(data);

  const term = data?.term;
  const student = data?.student;
  const academicCalendar = data?.academicCalendar;
  const classes = data?.classes;
  const unknownClasses = data?.student.unknownClasses;
  const auditLog = data?.auditLog;

  return (
    <>
      {isFetching ? (
        <div className="flex w-full items-center justify-center">Loading...</div>
      ) : (
        <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
          <div className="flex items-stretch justify-between">
            <StudentInfo student={student} />
            <div className="ml-15 min-h-[250px] flex-1">
              <AuditLog auditLog={auditLog} />
            </div>
          </div>

          <div className="mb-10 flex max-h-[500px] justify-between">
            {authUser.role === "student" ? (
              <AcademicCalendar calendar={academicCalendar} />
            ) : (
              <RegistrationHolds />
            )}

            <StudentCourses term={term} classes={classes} unknownClasses={unknownClasses} />
          </div>
        </div>
      )}
    </>
  );
}
