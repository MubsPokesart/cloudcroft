import { createContext } from "react";

/** Whether the surrounding `Form` is saving. */
export const FormPending = createContext(false);

/** Lets a saving `Form` keep the `Dialog` around it open, so a failed save still has its input. */
export const HoldDialogOpen = createContext<(held: boolean) => void>(() => {});
