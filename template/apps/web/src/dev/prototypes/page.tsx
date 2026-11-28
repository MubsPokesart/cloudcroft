import { useMountEffect } from "@croft/core/react";
import { Button, EmptyState, Link, snapKeyboardAction } from "@croft/ui";
import { useState } from "react";
import { listPrototypeSlugs } from "./registry.ts";
import type { Prototype } from "./types.ts";

export interface PrototypePageProps {
  readonly slug: string;
  readonly prototype: Prototype | null;
}

const DIGIT_KEY = /^[1-9]$/u;

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

function UnknownPrototype({ slug }: { readonly slug: string }) {
  const slugs = listPrototypeSlugs();
  return (
    <section className="flex flex-1 items-center justify-center p-6">
      <EmptyState
        title={`No prototype named "${slug}"`}
        description="Create apps/web/src/dev/prototypes/<slug>/index.tsx, or run /design-grill."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            {slugs.map((known) => (
              <Link key={known} href={`/prototypes/${known}`}>
                {known}
              </Link>
            ))}
          </div>
        }
      />
    </section>
  );
}

function VariantSwitcher({ prototype }: { readonly prototype: Prototype }) {
  const { variants } = prototype;
  const [index, setIndex] = useState(0);
  const [showTradeoffs, setShowTradeoffs] = useState(false);
  const count = variants.length;

  useMountEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
        return;
      }
      if (event.key === "ArrowRight") {
        snapKeyboardAction(() => setIndex((current) => (current + 1) % count));
      } else if (event.key === "ArrowLeft") {
        snapKeyboardAction(() => setIndex((current) => (current - 1 + count) % count));
      } else if (event.key === "t") {
        snapKeyboardAction(() => setShowTradeoffs((current) => !current));
      } else if (DIGIT_KEY.test(event.key)) {
        const target = Number(event.key) - 1;
        if (target < count) {
          snapKeyboardAction(() => setIndex(target));
        }
      }
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  });

  const active = variants[index];
  if (active === undefined) {
    return <EmptyState title={`${prototype.title} has no variants yet`} />;
  }
  const ActiveVariant = active.Component;

  return (
    <div className="fixed inset-0 z-30 overflow-auto bg-surface-canvas">
      <ActiveVariant />
      <aside
        aria-label="Variant switcher"
        className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col gap-3 rounded-xl border border-border-subtle bg-surface-elevated p-3 text-content-primary shadow-elevated"
      >
        {showTradeoffs ? (
          <table className="text-left text-sm">
            <caption className="pb-2 text-left font-semibold">{prototype.brief}</caption>
            <thead className="text-content-secondary">
              <tr>
                <th className="pr-4 font-medium">Key</th>
                <th className="pr-4 font-medium">Variant</th>
                <th className="font-medium">Tradeoff</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((variant, position) => (
                <tr key={variant.id}>
                  <td className="metric pr-4">{position + 1}</td>
                  <td className="pr-4">{variant.name}</td>
                  <td className="text-content-secondary">{variant.tradeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <span className="pr-2 text-sm font-semibold">{prototype.title}</span>
          {variants.map((variant, position) => (
            <Button
              key={variant.id}
              size="sm"
              variant={position === index ? "primary" : "secondary"}
              aria-pressed={position === index}
              onClick={() => setIndex(position)}
            >
              <span className="metric text-xs opacity-70">{position + 1}</span>
              {variant.name}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setShowTradeoffs((open) => !open)}>
            {showTradeoffs ? "Hide tradeoffs" : "Tradeoffs (t)"}
          </Button>
        </div>
      </aside>
    </div>
  );
}

export function PrototypePage({ slug, prototype }: PrototypePageProps) {
  if (prototype === null) {
    return <UnknownPrototype slug={slug} />;
  }
  return <VariantSwitcher prototype={prototype} />;
}
