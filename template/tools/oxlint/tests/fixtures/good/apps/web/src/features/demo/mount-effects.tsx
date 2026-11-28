import { useMountEffect } from "@croft/core/react";

export function Ticker({ onMount }: { readonly onMount: () => void }) {
  useMountEffect(onMount);
  return <p>ticking</p>;
}
