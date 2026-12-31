import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useTheme } from "@/lib/theme.ts";
import { AppLink, Button } from "@/ui/index.ts";

export const Route = createRootRoute({ component: Layout, notFoundComponent: NotFound });

function Layout() {
  const [theme, toggleTheme] = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border-subtle">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-6 py-3">
          <nav className="flex items-center gap-4 text-sm *:flex *:items-center pointer-coarse:*:min-h-11">
            <AppLink to="/" tone="muted" activeProps={{ "data-active": true }}>
              Search
            </AppLink>
            <AppLink to="/saved" tone="muted" activeProps={{ "data-active": true }}>
              Saved
            </AppLink>
          </nav>
          <Button
            variant="ghost"
            size="sm"
            className="-mr-3"
            aria-label={`Switch to ${other} theme`}
            onClick={toggleTheme}
          >
            {other === "dark" ? "Dark" : "Light"}
          </Button>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <AppLink to="/">Go home</AppLink>
    </>
  );
}
