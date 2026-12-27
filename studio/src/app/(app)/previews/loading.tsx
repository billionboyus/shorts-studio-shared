/** Skeleton for /previews while the workspace is scanned: a panel per video folder. */
import {SkeletonPageHeader, SkeletonPanel} from '@/components/ui/PageSkeletons';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <div className="stack">
        <SkeletonPanel rows={3} />
        <SkeletonPanel rows={2} />
      </div>
    </>
  );
}
