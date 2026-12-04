import { useQuery } from "@tanstack/react-query";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

export default function AuthContextProvider({ children }) {
  const {
    data: authUser, // authUser is an alias of data
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["authUser"],
    queryFn: async () => {
      const res = await api.get("/api/auth/verify");
      return res.data.user;
    },
  });

  return (
    <AuthContext.Provider value={{ authUser, isLoading, isError, error }}>
      {children}
    </AuthContext.Provider>
  );
}
