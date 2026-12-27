/** /settings: the owner's account (change password, end other sessions) and the Library's folders. */
import {ChangePasswordForm} from '@/components/settings/ChangePasswordForm';
import {LibraryFoldersCard} from '@/components/settings/LibraryFoldersCard';
import {SessionsCard} from '@/components/settings/SessionsCard';
import {PageHeader} from '@/components/ui/PageHeader';
import {requirePageUser} from '@/lib/auth-guard';
import {libraryFolders} from '@/services/library.service';
import {sessionsSummary} from '@/services/sessions.service';

export default async function SettingsPage() {
  const session = await requirePageUser();
  const sessions = await sessionsSummary(session);
  return (
    <>
      <PageHeader
        title="Settings"
        description="Your sign-in, active sessions and the Library's folders."
      />
      <div className="grid-2">
        <ChangePasswordForm
          username={session.owner.username}
          passwordChangedAt={session.owner.passwordChangedAt}
        />
        <SessionsCard sessions={sessions} />
        <LibraryFoldersCard folders={libraryFolders()} />
      </div>
    </>
  );
}
