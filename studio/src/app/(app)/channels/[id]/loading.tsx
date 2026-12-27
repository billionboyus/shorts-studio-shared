/** Skeleton for a channel's page while YouTube answers: header, numbers, then paired panels. */
import {SkeletonPageHeader, SkeletonPanel} from '@/components/ui/PageSkeletons';
import {Skeleton} from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <>
      <SkeletonPageHeader action />
      <div className="stats">
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
      </div>
      <div className="grid-2">
        <Skeleton shape="panel" size="full" />
        <Skeleton shape="panel" size="full" />
        <SkeletonPanel rows={5} thumb="wide" />
        <SkeletonPanel rows={5} thumb="wide" />
      </div>
    </>
  );
}
