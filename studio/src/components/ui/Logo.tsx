/** The Channel Tracker clapperboard, shared by the sidebar, sign-in and favicon. */
import {brand} from '@/config/brand';

export function Logo({size, title}: {size?: number; title?: string}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="64" height="64" rx="18" fill={brand.colors.accent} />
      <g fill="none" stroke={brand.colors.accentInk} strokeWidth="2.8" strokeLinejoin="round">
        <path d="M18 31h28v13a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2z" />
        <path d="m17 24 24-8a2 2 0 0 1 2.5 1.3l1.8 5.5-27.8 8.3-1.5-4.6a2 2 0 0 1 1-2.5z" />
        <path d="m23 22 6 5m4-8 6 5" />
      </g>
    </svg>
  );
}
