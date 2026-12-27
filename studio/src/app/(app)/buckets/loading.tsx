/** Skeleton for /buckets while the workspace is scanned: header and bucket cards. */
import {SkeletonPageHeader, SkeletonStyleCards} from '@/components/ui/PageSkeletons';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader action />
      <SkeletonStyleCards count={3} />
    </>
  );
}
