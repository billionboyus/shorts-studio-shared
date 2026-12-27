'use client';
/**
 * The sign-in form: username and password, posted to /api/auth/sign-in. On success the browser
 * has the session cookie and goes to the overview; on failure the API's message is shown.
 */
import {useRouter} from 'next/navigation';
import {useAction} from '@/hooks/useAction';
import {apiRequest} from '@/lib/api-client';
import {paths} from '@/lib/paths';

export function SignInForm() {
  const router = useRouter();
  const {run, busy, error} = useAction();

  const submit = async (form: FormData) => {
    const ok = await run(() =>
      apiRequest('auth/sign-in', {
        body: {username: form.get('username'), password: form.get('password')},
      }),
    );
    if (ok) {
      router.replace(paths.overview);
      router.refresh();
    }
  };

  return (
    <form className="stack" action={submit}>
      <label className="field">
        <span className="field-label">Username</span>
        <input
          className="input"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={32}
        />
      </label>
      <label className="field">
        <span className="field-label">Password</span>
        <input
          className="input"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
