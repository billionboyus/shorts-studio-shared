/**
 * The signed-in layout: a dark sidebar (logo, the disk space the Library's files use, navigation
 * with counts on Library and Previews, a link to the classic Studio for
 * comparing designs) and the page beside it, under a top bar with the breadcrumb.
 */
import {HardDrive} from 'lucide-react';
import {Logo} from '@/components/ui/Logo';
import {brand} from '@/config/brand';
import {formatBytes} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {LibraryTotals} from '@/types';
import {Breadcrumb} from './Breadcrumb';
import {NavLinks} from './NavLinks';

export function AppShell({
  classicUrl,
  totals,
  children,
}: {
  /** The classic Studio's address, or '' to hide the link. */
  classicUrl: string;
  totals: LibraryTotals;
  children: React.ReactNode;
}) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-heading">
            <Logo size={34} />
            <span className="brand-name">{brand.name}</span>
          </div>
          <span className="library-storage" title="Includes archived videos">
            <HardDrive size={13} aria-hidden="true" />
            {formatBytes(totals.bytes)} used · {totals.files}{' '}
            {totals.files === 1 ? 'file' : 'files'}
          </span>
        </div>
        <NavLinks
          classicUrl={classicUrl}
          counts={{
            [paths.library]: totals.finals,
            [paths.buckets]: totals.buckets.length,
            [paths.previews]: totals.previews,
          }}
        />
      </aside>
      <main className="shell-main">
        <div className="shell-content">
          <div className="topbar">
            <Breadcrumb />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
