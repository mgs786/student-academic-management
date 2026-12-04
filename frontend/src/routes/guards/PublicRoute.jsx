import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../contexts/AuthContext";

// PublicRoute surrounds routes only accessible by unauthenticated users
export default function PublicRoute() {
  const { authUser, isLoading, isError } = useContext(AuthContext);

  // Display full page loading screen while fetching current user's session
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-lg text-gray-500">Loading your session...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-lg text-gray-500">There was an error with loading the page.</p>
      </div>
    );
  }

  // Redirect authenticated user to the appropriate default page
  if (authUser) {
    switch (authUser.role) {
      case "student":
        return <Navigate to="/dashboard" replace />;
      case "instructor":
        return <Navigate to="/my-classes" replace />;
      case "academic_advisor":
        return <Navigate to="/requests/program-change-requests" replace />;
      case "registrar":
        // TEMPORARY (Replace path with "/search/users" later)
        return <Navigate to="/search/users/students" replace />;
      default:
        return <Navigate to="/404" replace />; // Should never be rendered in normal use
    }
  }

  return <Outlet />; // Render any child routes nested inside the current <Route>
}
