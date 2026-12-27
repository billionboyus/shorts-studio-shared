'use client';
/**
 * Change password: the current password, the new one twice. The server checks the rules and the
 * current password, then ends every other session; this form clears itself on success.
 */
import {useRouter} from 'next/navigation';
import {useRef, useState} from 'react';
import {useAction} from '@/hooks/useAction';
import {Panel} from '@/components/ui/Panel';
import {apiRequest} from '@/lib/api-client';
import {formatDateTime} from '@/lib/format';

export function ChangePasswordForm({
  username,
  passwordChangedAt,
}: {
  username: string;
  passwordChangedAt: string;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const {run, busy, error, setError} = useAction();
  const [saved, setSaved] = useState(false);

  const submit = async (data: FormData) => {
    setSaved(false);
    if (data.get('newPassword') !== data.get('confirmPassword')) {
      setError("The new passwords don't match.");
      return;
    }
    const ok = await run(() =>
      apiRequest('account/password', {
        body: {currentPassword: data.get('currentPassword'), newPassword: data.get('newPassword')},
      }),
    );
    if (!ok) return;
    form.current?.reset();
    setSaved(true);
    router.refresh();
  };

  return (
    <Panel
      title="Password"
      description={`Signed in as ${username}. Last changed ${formatDateTime(passwordChangedAt)}.`}
    >
      <form ref={form} className="stack" action={submit}>
        {/* Lets password managers save the new password under the right account. */}
        <input type="hidden" name="username" autoComplete="username" defaultValue={username} />
        <label className="field">
          <span className="field-label">Current password</span>
          <input
            className="input"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
          />
        </label>
        <label className="field">
          <span className="field-label">New password</span>
          <input
            className="input"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
          <span className="field-hint">At least 12 characters. A long phrase works well.</span>
        </label>
        <label className="field">
          <span className="field-label">Confirm new password</span>
          <input
            className="input"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className="form-success" role="status">
            Password changed. Every other session was signed out.
          </p>
        )}
        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Change password'}
          </button>
        </div>
      </form>
    </Panel>
  );
}
