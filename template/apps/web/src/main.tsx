import { Toaster, TooltipProvider } from "@croft/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createQueryClient } from "./api/query.ts";
import { loadDevRegistry } from "./dev-registry.ts";
import { createAppRouter } from "./router.tsx";
import { routeTree } from "./routeTree.gen.ts";
import "./styles.css";

const rootElement = document.querySelector("#root");
if (rootElement === null) {
  throw new Error("index.html is missing the #root element");
}

const queryClient = createQueryClient();
const router = createAppRouter(queryClient, await loadDevRegistry(routeTree));

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
);
