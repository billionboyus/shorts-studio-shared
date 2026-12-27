/** /previews: drafts, work files and sources in channel-shorts/videos, grouped by folder. */
import {PreviewGroups} from '@/components/previews/PreviewGroups';
import {PageHeader} from '@/components/ui/PageHeader';
import {requirePageUser} from '@/lib/auth-guard';
import {previewGroups} from '@/services/library.service';

/** When this request was served; a server page renders once per request, so this is stable. */
function requestTime(): number {
  return Date.now();
}

export default async function PreviewsPage() {
  await requirePageUser();
  const groups = await previewGroups();
  const now = requestTime();
  return (
    <>
      <PageHeader
        title="Previews"
        description="Draft and work files by video. Watch them here, then delete the ones you’re done with."
      />
      <PreviewGroups groups={groups} now={now} />
    </>
  );
}
