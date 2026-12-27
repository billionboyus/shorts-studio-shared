/** /sign-in: the owner's sign-in page. Already signed in → the overview. */
import {redirect} from 'next/navigation';
import {Lock} from 'lucide-react';
import {SignInForm} from '@/components/auth/SignInForm';
import {Logo} from '@/components/ui/Logo';
import {brand} from '@/config/brand';
import {currentSession} from '@/lib/auth-guard';
import {paths} from '@/lib/paths';

export default async function SignInPage() {
  if (await currentSession()) redirect(paths.overview);
  return (
    <main className="auth-screen">
      <div className="auth-box">
        <div className="auth-brand">
          <Logo size={44} />
          <div>
            <h1 className="auth-title">Sign in to {brand.name}</h1>
            <p className="muted">Keep every channel’s uploads on schedule.</p>
          </div>
        </div>
        <div className="auth-card">
          <SignInForm />
        </div>
        <p className="auth-foot row-center">
          <Lock size={12} aria-hidden="true" /> Private workspace · owner account only
        </p>
      </div>
    </main>
  );
}
