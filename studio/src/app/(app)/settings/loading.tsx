/** Skeleton for /settings while it loads. */
import {SkeletonPageHeader} from '@/components/ui/PageSkeletons';
import {Skeleton} from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <div className="grid-2">
        <Skeleton shape="panel" size="full" />
        <Skeleton shape="panel" size="full" />
      </div>
    </>
  );
}
