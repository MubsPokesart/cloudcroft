import { Button } from "@croft/ui";
import type { Prototype } from "../types.ts";

function QuietHero() {
  return (
    <section className="flex min-h-screen-safe flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-sm text-content-tertiary">Quiet</p>
      <h1 className="max-w-2xl text-5xl font-semibold tracking-tight text-balance">
        Ship calm software.
      </h1>
      <p className="prose text-content-secondary">
        Generous whitespace, one accent, and nothing that asks for attention it has not earned.
      </p>
      <Button size="lg">Get started</Button>
    </section>
  );
}

function BoldHero() {
  return (
    <section className="flex min-h-screen-safe flex-col justify-end gap-6 bg-surface-inverse p-10 text-content-inverse">
      <h1 className="text-7xl leading-none font-black tracking-tighter uppercase">
        Ship
        <br />
        loud.
      </h1>
      <div className="flex gap-3">
        <Button size="lg">Get started</Button>
        <Button size="lg" variant="secondary">
          Read the docs
        </Button>
      </div>
    </section>
  );
}

function EditorialHero() {
  return (
    <section className="grid min-h-screen-safe grid-cols-1 gap-10 px-10 py-20 md:grid-cols-[2fr_1fr]">
      <div className="flex flex-col gap-6">
        <p className="metric text-sm text-content-tertiary">Issue 01 · Spring</p>
        <h1 className="font-serif text-6xl leading-tight text-balance">
          Software, written like an essay.
        </h1>
      </div>
      <div className="flex flex-col justify-end gap-4 border-l border-border-subtle pl-6">
        <p className="prose text-content-secondary text-pretty">
          Serif display type and a reading column trade punch for credibility.
        </p>
        <Button variant="secondary">Start reading</Button>
      </div>
    </section>
  );
}

export const prototype: Prototype = {
  title: "Landing hero",
  brief: "Three divergent directions for the first screen.",
  variants: [
    {
      id: "quiet",
      name: "Quiet",
      tradeoff: "Calm and trustworthy; low energy can read as generic.",
      Component: QuietHero,
    },
    {
      id: "bold",
      name: "Bold",
      tradeoff: "Memorable and confident; hard to extend to dense product UI.",
      Component: BoldHero,
    },
    {
      id: "editorial",
      name: "Editorial",
      tradeoff: "Credible and distinctive; serif display needs care on small screens.",
      Component: EditorialHero,
    },
  ],
};
