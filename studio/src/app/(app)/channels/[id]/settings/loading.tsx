/** Skeleton for a channel's settings while YouTube answers. */
import {SkeletonPageHeader} from '@/components/ui/PageSkeletons';
import {Skeleton} from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <div className="grid-2">
        <Skeleton shape="panel" size="full" />
        <div className="stack">
          <Skeleton shape="stat" size="full" />
          <Skeleton shape="stat" size="full" />
        </div>
      </div>
    </>
  );
}
