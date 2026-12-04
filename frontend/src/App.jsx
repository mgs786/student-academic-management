import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes";
import AuthContextProvider from "./contexts/AuthContextProvider";
import TermContextProvider from "./contexts/TermContextProvider";

// Query client shared by ALL components; all components have access to the same cached data
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthContextProvider>
        <TermContextProvider>
          <BrowserRouter>
            <Toaster position="bottom-right" />
            <AppRoutes />
          </BrowserRouter>
        </TermContextProvider>
      </AuthContextProvider>
    </QueryClientProvider>
  );
}

export default App;
