
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { MutationCache, QueryClient,QueryClientProvider } from "@tanstack/react-query";
  import { errorMessage, notify } from "./app/components/feedback";

  const queryClient = new QueryClient({
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, mutation) =>
        notify(String(mutation.options.meta?.successMessage || "Changes saved successfully."), "success"),
      onError: error => notify(errorMessage(error), "error")
    })
  });

  createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
  <App />
  </QueryClientProvider>);
  
