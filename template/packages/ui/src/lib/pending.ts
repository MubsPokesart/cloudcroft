import { createContext } from "react";

/** Whether the surrounding `Form` is saving. */
export const FormPending = createContext(false);

/** Keeps the surrounding `Dialog` open, so a failed save still has its input. Returns the release. */
export const HoldDialogOpen = createContext<() => () => void>(() => () => {});
