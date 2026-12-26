import type { ComponentProps } from "react";

/** A `render` for modal popups, so a second Enter during the exit motion cannot act again. */
export function inertWhileClosing(
  props: ComponentProps<"div">,
  { open }: { readonly open: boolean },
) {
  return <div {...props} inert={!open} />;
}
