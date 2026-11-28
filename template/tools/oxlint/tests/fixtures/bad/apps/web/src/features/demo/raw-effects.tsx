import { useEffect } from "react";

export function Ticker({ onMount }: { readonly onMount: () => void }) {
  useEffect(onMount, [onMount]);
  return <p>ticking</p>;
}
