/** Skeleton for a channel's analytics while YouTube answers. */
import {Skeleton} from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <div className="stack">
      <Skeleton shape="title" size="sm" />
      <Skeleton shape="text" size="lg" />
      <div className="stats stats-5">
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
        <Skeleton shape="stat" size="full" />
      </div>
      <Skeleton shape="panel" size="full" />
    </div>
  );
}
