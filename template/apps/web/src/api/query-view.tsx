import { Button } from "@croft/ui";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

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
  const { data, isError, isFetching, refetch } = query;
  if (data === undefined && !isError) {
    return isFetching || query.fetchStatus === "paused" ? (
      <>
        <output className="sr-only">Loading</output>
        {loading}
      </>
    ) : null;
  }
  return (
    <>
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
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : null}
      {data === undefined ? null : renderEmpty(data) || children(data)}
    </>
  );
}
