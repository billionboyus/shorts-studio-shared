/** The square back button left of a page's title (a bucket, a channel): an arrow with its destination as the tooltip. */
import {ChevronLeft} from 'lucide-react';
import Link from 'next/link';

export function BackButton({href, label}: {href: string; label: string}) {
  return (
    <Link
      className="btn btn-secondary btn-icon page-back"
      href={href}
      aria-label={label}
      title={label}
    >
      <ChevronLeft size={18} aria-hidden="true" />
    </Link>
  );
}
