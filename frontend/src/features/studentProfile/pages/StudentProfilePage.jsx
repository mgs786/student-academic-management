import { useParams, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../../components/layouts/Layout";
import { getStudentProfile } from "../api/getStudentProfile";

export default function StudentProfilePage() {
  const { studentId } = useParams();

  const { data: student, isFetching } = useQuery({
    queryKey: ["studentProfile", studentId],
    queryFn: () => getStudentProfile(studentId),
  });

  console.log(student);

  return (
    <>
      {!isFetching && (
        <Layout student={student}>
          <Outlet />
        </Layout>
      )}
    </>
  );
}
