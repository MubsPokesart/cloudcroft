import { createRoute } from "@tanstack/react-router";
import { GreetingCard } from "../features/greeting/index.ts";
import { rootRoute } from "./root.tsx";

function HomePage() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16">
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">Welcome to croft</h1>
        <p className="prose text-content-secondary text-pretty">
          A guarded TypeScript + React monorepo. Edit a feature in apps/web/src/features and the
          gates keep it honest.
        </p>
      </div>
      <GreetingCard />
    </section>
  );
}

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});
