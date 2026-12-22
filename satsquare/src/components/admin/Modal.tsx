"use client";

import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/Button";

interface Props {
  title: string;
  submitLabel: string;
  danger?: boolean;
  onClose: () => void;
  /** The dialog closes when this ends, and stays open with a message when it throws. */
  onSubmit: () => Promise<void>;
  children: React.ReactNode;
}

export default function Modal({ title, submitLabel, danger, onClose, onSubmit, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [busy, setBusy] = useState(false);
  // A toast would be drawn under the open dialog.
  const [problem, setProblem] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      await onSubmit();
      onClose();
    } catch (error: any) {
      setProblem(error.message);
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialog} className="ss-modal" aria-labelledby={heading} onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id={heading}>{title}</h2>
        {children}
        {problem && (
          <p className="ss-error" role="alert">
            {problem}
          </p>
        )}
        <div className="ss-modal-actions">
          <Button ghost onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className={danger ? "ss-btn-danger" : undefined} disabled={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
