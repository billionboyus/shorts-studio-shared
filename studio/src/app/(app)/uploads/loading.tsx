/** Skeleton for /uploads while YouTube answers: the schedule and the upload records. */
import {SkeletonPageHeader, SkeletonPanel} from '@/components/ui/PageSkeletons';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader />
      <div className="stack">
        <SkeletonPanel rows={3} thumb="wide" />
        <SkeletonPanel rows={4} />
      </div>
    </>
  );
}
