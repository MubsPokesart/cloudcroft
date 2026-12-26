import { Button } from "@croft/ui";
import type { UseQueryResult } from "@tanstack/react-query";
import { useRef, type ReactNode } from "react";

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
  const { data, isError, isPending, isFetching, fetchStatus, refetch } = query;
  const region = useRef<HTMLDivElement>(null);
  if (isPending && fetchStatus === "idle") return null;

  const tryAgain = (): void => {
    // The button goes away as soon as loading starts, and focus must not go with it.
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
      ) : null}
      {data === undefined ? null : renderEmpty(data) || children(data)}
    </div>
  );
}
