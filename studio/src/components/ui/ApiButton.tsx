'use client';
/**
 * A button that runs one async action (usually an API call): it shows `busyLabel` and is disabled
 * while the action runs, and shows the action's error under it. `onDone` runs after success.
 */
import type {ButtonHTMLAttributes, ReactNode} from 'react';
import {useAction} from '@/hooks/useAction';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
  action: () => Promise<unknown>;
  busyLabel?: ReactNode;
  onDone?: () => void;
};

export function ApiButton({action, busyLabel, onDone, children, disabled, ...button}: Props) {
  const {run, busy, error} = useAction();
  const click = async () => {
    const ok = await run(async () => {
      await action();
      return true;
    });
    if (ok) onDone?.();
  };
  return (
    <>
      <button type="button" {...button} disabled={disabled || busy} onClick={() => void click()}>
        {busy && busyLabel ? busyLabel : children}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
