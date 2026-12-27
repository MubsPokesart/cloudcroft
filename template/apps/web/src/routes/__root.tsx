import { Button, Link } from "@croft/ui";
import type { QueryClient } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { AppLink } from "../shared/app-link.tsx";
import { useTheme } from "../shared/theme.ts";
import type { DevLink } from "../dev-types.ts";

export interface RouterContext {
  readonly queryClient: QueryClient;
  readonly devLinks: readonly DevLink[];
}

function ThemeToggle() {
  const [theme, toggle] = useTheme();
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <Button variant="ghost" size="sm" aria-label={label} onClick={toggle}>
      {theme === "dark" ? "Light" : "Dark"}
    </Button>
  );
}

function RootLayout() {
  const { devLinks } = Route.useRouteContext();
  return (
    <div className="flex min-h-screen-safe flex-col bg-surface-canvas text-content-primary">
      <header className="flex items-center justify-between gap-4 border-b border-border-subtle px-6 py-3">
        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm *:flex *:items-center pointer-coarse:*:min-h-11"
        >
          <AppLink to="/" tone="plain" className="font-semibold">
            croft
          </AppLink>
          <AppLink to="/saved" tone="muted">
            Saved
          </AppLink>
          {devLinks.map((link) => (
            <Link key={link.href} href={link.href} tone="muted">
              {link.label}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <AppLink to="/">Go home</AppLink>
    </section>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
});
