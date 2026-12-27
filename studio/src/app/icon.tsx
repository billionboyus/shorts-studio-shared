/** The favicon (/icon): the Logo component rendered to a 64×64 PNG. */
import {ImageResponse} from 'next/og';
import {Logo} from '@/components/ui/Logo';

export const size = {width: 64, height: 64};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(<Logo size={64} />, size);
}
