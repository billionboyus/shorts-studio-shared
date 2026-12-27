'use client';
/**
 * The sidebar's page links, with the current page marked and counts on Library, Buckets and
 * Previews.
 */
import {LibraryBig, Settings} from 'lucide-react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {paths} from '@/lib/paths';
import {navItemFor, navItems} from './nav-items';
import {NewTabLink} from '@/components/ui/NewTabLink';

export function NavLinks({
  classicUrl,
  counts,
}: {
  classicUrl: string;
  counts: Partial<Record<string, number>>;
}) {
  const pathname = usePathname();
  const current = navItemFor(pathname);
  return (
    <nav className="nav" aria-label="Main">
      <span className="nav-label">Workspace</span>
      {navItems
        .filter(item => item.href !== paths.settings)
        .map(({href, label, icon: Icon}) => {
          const active = current?.href === href;
          return (
            <Link
              key={href}
              href={href}
              className={`nav-link${active ? ' nav-link-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
              {counts[href] !== undefined && <span className="nav-count">{counts[href]}</span>}
            </Link>
          );
        })}
      <div className="nav-footer">
        {classicUrl && (
          <NewTabLink className="nav-link" href={classicUrl}>
            <LibraryBig size={16} aria-hidden="true" />
            Classic Studio
          </NewTabLink>
        )}
        <Link
          href={paths.settings}
          className={`nav-link${current?.href === paths.settings ? ' nav-link-active' : ''}`}
          aria-current={current?.href === paths.settings ? 'page' : undefined}
        >
          <Settings size={16} aria-hidden="true" />
          Settings
        </Link>
      </div>
    </nav>
  );
}
