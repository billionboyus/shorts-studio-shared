'use client';
/** The top bar's breadcrumb: "Workspace / <current page>". */
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {LayoutGrid} from 'lucide-react';
import {paths} from '@/lib/paths';
import {navItemFor} from './nav-items';

export function Breadcrumb() {
  const current = navItemFor(usePathname());
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link href={paths.overview} className="breadcrumb-home">
        <LayoutGrid size={14} aria-hidden="true" />
        Workspace
      </Link>
      {current && (
        <>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{current.label}</span>
        </>
      )}
    </nav>
  );
}
