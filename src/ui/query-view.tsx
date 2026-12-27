import type { UseQueryResult } from "@tanstack/react-query";
import { useRef, type ReactNode } from "react";
import { Button } from "./button.tsx";

export interface QueryViewProps<T> {
  readonly query: UseQueryResult<T>;
  /** Shown until the first answer, such as a `Skeleton` the size of the result. */
  readonly loading: ReactNode;
  /** `(items) => items.length === 0 && <EmptyState … />`, or `null` for data that is never empty. */
  readonly empty: ((data: T) => ReactNode) | null;
  /** What went wrong in the reader's words, such as "Could not load your projects." */
  readonly error: string;
  readonly children: (data: T) => ReactNode;
}

/**
 * Shows what `useQuery` returned: loading, empty, failed with a retry, or the data. Data already on
 * screen stays there when a refresh fails.
 */
export function QueryView<T>({ query, loading, empty, error, children }: QueryViewProps<T>) {
  const { data, isError, isFetching, isPending, refetch } = query;
  const region = useRef<HTMLDivElement>(null);

  const tryAgain = (): void => {
    // The button goes away once loading starts, and keyboard focus should not go with it.
    region.current?.focus({ preventScroll: true });
    void refetch();
  };

  return (
    <div ref={region} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {isPending ? (
        <>
          <output className="sr-only">Loading</output>
          {loading}
        </>
      ) : null}
      {isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <p className="text-content-danger">
            {error}
            {data === undefined ? null : " This may be out of date."}
          </p>
          <Button variant="secondary" size="sm" disabled={isFetching} onClick={tryAgain}>
            Try again
          </Button>
        </div>
      ) : null}
      {data === undefined ? null : empty?.(data) || children(data)}
    </div>
  );
}
