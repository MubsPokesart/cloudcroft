# cloudcroft

An agentic TypeScript + React web-app scaffolder (`create-cloudcroft`) inspired by Lauren Tan's Dune — built so low-context coding agents produce remarkable UI/UX and clean, fast code by default across all four layers of the inverse pyramid.

```sh
bunx create-cloudcroft my-app             # web app and API; asks about SQLite
bunx create-cloudcroft my-app --sqlite    # the API keeps its data in a SQLite file, with migrations
bunx create-cloudcroft my-app --web-only  # no API; data stays in the browser, so no SQLite either
```

See [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) for the full architecture, locked decisions, and phased implementation roadmap.
