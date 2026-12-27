'use client';
/** Active sessions: how many there are, and a button that signs out every other one. */
import {useRouter} from 'next/navigation';
import {ApiButton} from '@/components/ui/ApiButton';
import {Panel} from '@/components/ui/Panel';
import {apiRequest} from '@/lib/api-client';
import {paths} from '@/lib/paths';
import {formatDateTime} from '@/lib/format';
import type {SessionsSummary} from '@/types';

export function SessionsCard({sessions}: {sessions: SessionsSummary}) {
  const router = useRouter();
  const others = sessions.active - 1;
  return (
    <Panel title="Sessions" description="Devices signed in to this workspace.">
      <div className="stack">
        <p className="small">
          This session signed in {formatDateTime(sessions.currentSince)}.{' '}
          {others > 0
            ? `${others} other session${others === 1 ? ' is' : 's are'} signed in.`
            : 'No other sessions are signed in.'}
        </p>
        <div className="row-center">
          <ApiButton
            className="btn btn-secondary"
            busyLabel="Signing out…"
            action={() => apiRequest('auth/sign-out', {body: {}})}
            onDone={() => {
              router.replace(paths.signIn);
              router.refresh();
            }}
          >
            Sign out
          </ApiButton>
          <ApiButton
            className="btn btn-secondary"
            disabled={others < 1}
            busyLabel="Signing out…"
            action={() => apiRequest('account/sessions', {body: {}})}
            onDone={() => router.refresh()}
          >
            Sign out other sessions
          </ApiButton>
        </div>
      </div>
    </Panel>
  );
}
