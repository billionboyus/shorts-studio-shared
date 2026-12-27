'use client';
/**
 * The one confirm-then-act button (deletes, disconnects): the first click asks "Are you sure?"
 * inline with Confirm and Cancel; Confirm runs the action, showing its error if it fails.
 */
import {useState, type ReactNode} from 'react';
import {useAction} from '@/hooks/useAction';

export function ConfirmButton({
  label,
  question,
  confirmLabel = 'Confirm',
  action,
  onDone,
  className = 'btn btn-secondary',
  ariaLabel,
}: {
  label: ReactNode;
  question: string;
  confirmLabel?: string;
  action: () => Promise<unknown>;
  onDone?: () => void;
  className?: string;
  /** The button's accessible name when `label` is only an icon. */
  ariaLabel?: string;
}) {
  const [asking, setAsking] = useState(false);
  const {run, busy, error} = useAction();
  const confirm = async () => {
    const ok = await run(async () => {
      await action();
      return true;
    });
    if (ok) {
      setAsking(false);
      onDone?.();
    }
  };
  if (!asking)
    return (
      <button
        type="button"
        className={className}
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span className="confirm-question">{question}</span>
      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={busy}
        onClick={() => void confirm()}
      >
        {busy ? 'Working…' : confirmLabel}
      </button>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={busy}
        onClick={() => setAsking(false)}
      >
        Cancel
      </button>
      {error && (
        <span className="form-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
