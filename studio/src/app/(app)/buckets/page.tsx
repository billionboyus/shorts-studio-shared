/** /buckets: every Library bucket as a card (its channel, videos, what's out), and making one. */
import {BucketsBoard} from '@/components/buckets/BucketsBoard';
import {requirePageUser} from '@/lib/auth-guard';
import {bucketCards, libraryView} from '@/services/library.service';

export default async function BucketsPage() {
  await requirePageUser();
  const [cards, view] = await Promise.all([bucketCards(), libraryView()]);
  return <BucketsBoard cards={cards} channels={view.channels} />;
}
