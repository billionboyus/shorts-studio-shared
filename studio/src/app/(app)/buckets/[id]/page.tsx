/**
 * /buckets/[id]: one bucket's finals (or, for "unsorted", the finals in no bucket) in the Library's
 * table, filters and player, with a back button to Buckets and deleting the bucket. An unknown
 * bucket is a 404.
 */
import {notFound} from 'next/navigation';
import {DeleteBucketButton} from '@/components/buckets/DeleteBucketButton';
import {LibraryBrowser} from '@/components/library/LibraryBrowser';
import {PageHeader} from '@/components/ui/PageHeader';
import {requirePageUser} from '@/lib/auth-guard';
import {paths} from '@/lib/paths';
import {libraryView} from '@/services/library.service';

/** The back button beside the title. */
const back = {href: paths.buckets, label: 'Back to Buckets'};

export default async function BucketPage({params}: {params: Promise<{id: string}>}) {
  await requirePageUser();
  const {id} = await params;
  const view = await libraryView();
  if (id === 'unsorted')
    return (
      <>
        <PageHeader
          back={back}
          title="Unsorted"
          description="Finals that aren't in a bucket yet."
        />
        <LibraryBrowser view={view} bucket="none" />
      </>
    );
  const bucket = view.buckets.find(item => item.id === id);
  if (!bucket) notFound();
  return (
    <>
      <PageHeader
        back={back}
        title={bucket.name}
        description={
          bucket.channelName
            ? `Finals for ${bucket.channelName}. Deleting the bucket keeps its videos.`
            : 'A bucket of finals. Deleting the bucket keeps its videos.'
        }
        actions={<DeleteBucketButton id={bucket.id} name={bucket.name} />}
      />
      <LibraryBrowser view={view} bucket={bucket.id} />
    </>
  );
}
