/** Settings: the folders the Library and Previews read, and where deleted videos go. */
import {Panel} from '@/components/ui/Panel';
import type {LibraryFolders} from '@/types';

export function LibraryFoldersCard({folders}: {folders: LibraryFolders}) {
  return (
    <Panel
      title="Library folders"
      description="Set STUDIO_WORKSPACE and STUDIO_TRASH_DIR in .env.local to change them."
    >
      <dl className="facts">
        <dt>Workspace</dt>
        <dd className="truncate">{folders.workspace}</dd>
        <dt>Finals (Library)</dt>
        <dd>{folders.finals.join(', ')}</dd>
        <dt>Drafts (Previews)</dt>
        <dd>{folders.previews.join(', ')}</dd>
        <dt>Deleted videos go to</dt>
        <dd className="truncate">{folders.trash}</dd>
      </dl>
    </Panel>
  );
}
