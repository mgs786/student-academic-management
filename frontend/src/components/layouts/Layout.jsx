import Header from "../Header";
import Navbar from "../Navbar";
import { useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";

export default function Layout({ children, student }) {
  const { authUser } = useContext(AuthContext);

  return (
    <div className="flex h-screen flex-col">
      <Header />
      <div className="flex grow overflow-y-auto">
        <Navbar
          role={authUser.role}
          mode={student ? "studentProfile" : undefined}
          student={student}
        />
        {children}
      </div>
    </div>
  );
}
