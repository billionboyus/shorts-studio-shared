/**
 * /library: every final render from channel-shorts/, with filters and the docked player. Buckets
 * have their own page; an old /library?bucket=… link goes there.
 */
import {redirect} from 'next/navigation';
import {LibraryBrowser} from '@/components/library/LibraryBrowser';
import {PageHeader} from '@/components/ui/PageHeader';
import {requirePageUser} from '@/lib/auth-guard';
import {paths} from '@/lib/paths';
import {libraryView} from '@/services/library.service';

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{bucket?: string | string[]}>;
}) {
  await requirePageUser();
  const {bucket} = await searchParams;
  if (typeof bucket === 'string' && /^[\w-]{1,64}$/.test(bucket))
    redirect(paths.bucket(bucket === 'none' ? 'unsorted' : bucket));
  const view = await libraryView();
  return (
    <>
      <PageHeader
        title="Library"
        description="Every final render: play them, upload them, and track where they were posted."
      />
      <LibraryBrowser view={view} />
    </>
  );
}
