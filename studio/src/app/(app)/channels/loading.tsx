/** Skeleton for /channels while YouTube answers: header with its button, then channel rows. */
import {SkeletonPageHeader, SkeletonRows} from '@/components/ui/PageSkeletons';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader action />
      <div className="panel">
        <SkeletonRows rows={3} thumb="none" />
      </div>
    </>
  );
}
