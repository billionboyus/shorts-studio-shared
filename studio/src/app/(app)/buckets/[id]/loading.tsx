/** Skeleton for /buckets/[id] while the workspace is scanned: header, toolbar card and video rows. */
import {SkeletonPageHeader, SkeletonRows, SkeletonToolbar} from '@/components/ui/PageSkeletons';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <SkeletonToolbar />
      <div className="panel">
        <SkeletonRows rows={7} />
      </div>
    </>
  );
}
