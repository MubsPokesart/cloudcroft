import { Button } from "@croft/ui";
import type { UseQueryResult } from "@tanstack/react-query";
import { useRef, type ReactNode, type RefObject } from "react";

export interface QueryErrorProps {
  readonly query: UseQueryResult;
  /** Gets focus on "Try again", since the button goes away once loading starts. */
  readonly focusOnRetry: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

/** What went wrong and a retry, or nothing. `QueryView` includes it; use it alone for a side query. */
export function QueryError({ query, focusOnRetry, children }: QueryErrorProps) {
  const { isEnabled, isError, isFetching, refetch } = query;
  if (!isEnabled || !isError) return null;
  const tryAgain = (): void => {
    focusOnRetry.current?.focus({ preventScroll: true });
    void refetch();
  };
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
      <p className="text-content-danger">{children}</p>
      <Button
        variant="secondary"
        size="sm"
        disabled={isFetching}
        focusableWhenDisabled
        onClick={tryAgain}
      >
        Try again
      </Button>
    </div>
  );
}

export interface QueryViewProps<T> {
  readonly query: UseQueryResult<T>;
  /** Shown until the first answer, such as skeletons shaped like the result. */
  readonly loading: ReactNode;
  /** `(items) => items.length === 0 && <EmptyState … />`; pass `() => null` if it is never empty. */
  readonly renderEmpty: (data: T) => ReactNode;
  /** What went wrong in the reader's words, such as "Could not load your projects." */
  readonly error: string;
  readonly children: (data: T) => ReactNode;
}

/**
 * The approved way to show a `useApiQuery` result. Every state is a required prop, a failure offers
 * a retry, and data that is already on screen stays there when a refresh fails.
 */
export function QueryView<T>({ query, loading, renderEmpty, error, children }: QueryViewProps<T>) {
  const { data, isEnabled, isPending } = query;
  const region = useRef<HTMLDivElement>(null);
  if (!isEnabled && data === undefined) return null;

  return (
    <div ref={region} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {isPending ? (
        <>
          <output className="sr-only">Loading</output>
          {loading}
        </>
      ) : null}
      <QueryError query={query} focusOnRetry={region}>
        {error}
        {data === undefined ? null : " This may be out of date."}
      </QueryError>
      {data === undefined ? null : renderEmpty(data) || children(data)}
    </div>
  );
}
