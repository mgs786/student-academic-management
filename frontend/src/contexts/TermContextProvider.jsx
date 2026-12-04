import { useQuery } from "@tanstack/react-query";
import api from "../api/axios";
import { TermContext } from "./TermContext";

export default function TermContextProvider({ children }) {
  const {
    data: currentTerm,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["term"],
    queryFn: async () => {
      const res = await api.get("/api/current-date/term");
      return res.data.data.currentTerm;
    },
  });

  return (
    <TermContext.Provider value={{ currentTerm, isLoading, isError, error }}>
      {children}
    </TermContext.Provider>
  );
}
