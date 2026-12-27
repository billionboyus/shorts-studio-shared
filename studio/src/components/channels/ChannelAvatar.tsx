/** A channel's YouTube picture, or its first letter when there is none. */
import Image from 'next/image';
import {initialOf} from '@/lib/format';

export function ChannelAvatar({
  name,
  picture,
  size = 40,
}: {
  name: string;
  picture: string;
  size?: 14 | 18 | 24 | 32 | 40 | 56;
}) {
  if (!picture)
    return <span className={`channel-avatar channel-avatar-${size}`}>{initialOf(name)}</span>;
  return (
    <Image
      className={`channel-avatar channel-avatar-${size}`}
      src={picture}
      alt=""
      width={size}
      height={size}
    />
  );
}
