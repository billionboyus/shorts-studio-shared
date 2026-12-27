/**
 * A link that opens in a new tab and says so: a small arrow icon after the text, an "Opens in a new
 * tab" tooltip, and the same words for screen readers. Every link that leaves Studio (YouTube,
 * Google, sources) uses it, so they all look and behave the same.
 */
import {ArrowUpRight, type LucideIcon} from 'lucide-react';
import type {ComponentProps, ReactNode} from 'react';

type Props = Omit<ComponentProps<'a'>, 'target' | 'rel' | 'children'> & {
  href: string;
  children: ReactNode;
  /** The trailing icon (an arrow by default); null for none, e.g. when the link is a picture. */
  icon?: LucideIcon | null;
  iconSize?: number;
};

export function NewTabLink({
  href,
  children,
  icon: Icon = ArrowUpRight,
  iconSize = 14,
  title,
  className = '',
  ...rest
}: Props) {
  // A cut-off title ("truncate") is trimmed inside the link, so the icon after it stays visible.
  const classes = className.split(' ').filter(Boolean);
  const truncate = classes.includes('truncate');
  // "new-tab-link" keeps the hidden screen-reader text inside the link, so it can't stretch the page
  // from inside a scrolling table.
  const linkClass = [
    ...classes.filter(name => name !== 'truncate'),
    'new-tab-link',
    ...(truncate ? ['new-tab-truncate'] : []),
  ].join(' ');
  return (
    <a
      {...rest}
      className={linkClass}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={title ?? 'Opens in a new tab'}
    >
      {truncate ? <span className="truncate">{children}</span> : children}
      {Icon && <Icon className="new-tab-icon" size={iconSize} aria-hidden="true" />}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
