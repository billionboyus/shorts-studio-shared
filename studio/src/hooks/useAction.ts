'use client';
/**
 * Busy and error state for one async action (a save, a connect, a delete): `run` marks it busy,
 * catches its error into `error` (and returns undefined), and clears both when it finishes.
 */
import {useCallback, useState} from 'react';
import {errorMessage} from '@/lib/format';

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    setError('');
    try {
      return await action();
    } catch (failure) {
      setError(errorMessage(failure));
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);

  return {run, busy, error, setError};
}
