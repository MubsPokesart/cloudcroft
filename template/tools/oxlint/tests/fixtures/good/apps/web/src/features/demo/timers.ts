import { after } from "@croft/core/timers";

export function remindLater(remind: () => void): () => void {
  return after(1000, remind);
}
