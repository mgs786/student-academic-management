import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";
import { TermContext } from "../../contexts/TermContext";

// ProtectedRoute surrounds routes only accessible by authenticated users; further access control
// constraints are specified in its props
export default function ProtectedRoute({
  allowedRoles,
  allowedAdvisorLevels,
  allowedCollegeAdvisors,
}) {
  const { authUser, isLoading: isAuthLoading, isError: isAuthError } = useContext(AuthContext);
  const { isLoading: isTermLoading, isError: isTermError } = useContext(TermContext);
  const location = useLocation();

  // Display full page loading screen while fetching current user's session and/or the current term
  if (isAuthLoading || isTermLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-lg text-gray-500">Loading your session...</p>
      </div>
    );
  }

  if (isAuthError || isTermError) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-lg text-gray-500">There was an error with loading the page.</p>
      </div>
    );
  }

  // Redirect user to login page if unauthenticated
  if (!authUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Redirect user to unauthorized page if they're not an authorized role
  if (allowedRoles && !allowedRoles.includes(authUser.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Redirect user to unauthorized page if they're not an authorized academic advisor level
  if (
    authUser.role === "academic_advisor" &&
    allowedAdvisorLevels &&
    !allowedAdvisorLevels.includes(authUser.advisorLevel)
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Redirect user to unauthorized page if they're not an authorized college academic advisor
  if (
    authUser.role === "academic_advisor" &&
    authUser.advisorLevel === "college" &&
    allowedCollegeAdvisors &&
    !allowedCollegeAdvisors.some((collegeAcronym) =>
      authUser.advisorCollegeAcronyms.includes(collegeAcronym),
    )
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />; // Render any child routes nested inside the current <Route>
}
