/** Skeleton for /content-styles while it loads: the stacked style cards. */
import {SkeletonPageHeader, SkeletonStyleCards} from '@/components/ui/PageSkeletons';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <SkeletonStyleCards />
    </>
  );
}
