import { createContext, type Dispatch, type SetStateAction } from "react";

/** Whether the surrounding `Form` is saving. */
export const FormPending = createContext(false);

/**
 * Counts the `Form`s that are saving inside a `Dialog`, which stays open until none is, so a failed
 * save still has its input.
 */
export const SetSavingForms = createContext<Dispatch<SetStateAction<number>>>(() => {});
