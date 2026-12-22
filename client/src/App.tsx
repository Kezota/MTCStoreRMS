import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { routes } from "./routes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { isAxiosError } from "axios";

const router = createBrowserRouter(routes);

// "always": without signal, fail and offer to try again. The default would wait
// silently for the connection, which looks like an empty shop or a stuck button.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: "always",
      refetchOnReconnect: true,
      // Trying again can't change a refusal (4xx), and a timeout already took long
      retry: (count, error) =>
        count < 2 &&
        !(
          isAxiosError(error) &&
          (error.code === "ECONNABORTED" || (error.response?.status ?? 500) < 500)
        ),
    },
    mutations: { networkMode: "always" },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-center" reverseOrder={false} />
    </QueryClientProvider>
  );
}

export default App;
