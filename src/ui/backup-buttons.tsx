import { useRef, useState } from "react";
import { type Backup, createBackup, readBackup, restoreBackup } from "@/lib/local-store.ts";
import { Button } from "./button.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { toast } from "./toast.tsx";

function download(): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([createBackup()], { type: "application/json" }));
  link.download = `${document.title} ${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
}

/**
 * Saves everything `createLocalStore` holds to a file, and brings it back. For apps that keep their
 * data in the browser: Safari deletes it after 7 days of use without a visit to the app.
 */
export function BackupButtons() {
  const picker = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup>();
  const [confirming, setConfirming] = useState(false);

  const pick = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return;
    const picked = readBackup(await file.text());
    if (picked === undefined) {
      toast({ title: "That file is not a backup.", type: "error" });
      return;
    }
    setBackup(picked);
    setConfirming(true);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={download}>
        Download backup
      </Button>
      <Button variant="secondary" onClick={() => picker.current?.click()}>
        Restore backup
      </Button>
      <input
        ref={picker}
        type="file"
        accept="application/json,.json"
        aria-label="Backup file"
        className="hidden"
        onChange={({ currentTarget }) => {
          void pick(currentTarget.files?.[0]);
          // So that picking the same file again counts as a change.
          currentTarget.value = "";
        }}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Replace what is here now?"
        description="The backup takes the place of the data in this browser. This cannot be undone."
        confirmLabel="Replace my data"
        onConfirm={() => restoreBackup(backup ?? {})}
      />
    </div>
  );
}
