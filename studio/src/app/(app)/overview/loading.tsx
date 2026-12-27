/** Skeleton for /overview while YouTube answers. */
import {SkeletonPageHeader} from '@/components/ui/PageSkeletons';
import {Skeleton} from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <div className="stack">
        <div className="stats">
          <Skeleton shape="stat" size="full" />
          <Skeleton shape="stat" size="full" />
          <Skeleton shape="stat" size="full" />
          <Skeleton shape="stat" size="full" />
        </div>
        <div className="channel-grid">
          <Skeleton shape="panel" size="full" />
          <Skeleton shape="panel" size="full" />
        </div>
      </div>
    </>
  );
}
