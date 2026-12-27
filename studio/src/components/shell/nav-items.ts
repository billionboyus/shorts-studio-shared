/** The sidebar's pages, in order: one list for the navigation and the top bar's breadcrumb. */
import {
  Boxes,
  Clapperboard,
  FileVideoCamera,
  ClockArrowUp,
  Layers,
  LayoutDashboard,
  MonitorPlay,
  Settings,
} from 'lucide-react';
import {paths} from '@/lib/paths';

export const navItems = [
  {href: paths.overview, label: 'Overview', icon: LayoutDashboard},
  {href: paths.channels, label: 'Channels', icon: MonitorPlay},
  {href: paths.uploads, label: 'Uploads', icon: ClockArrowUp},
  {href: paths.library, label: 'Library', icon: Clapperboard},
  {href: paths.buckets, label: 'Buckets', icon: Boxes},
  {href: paths.previews, label: 'Previews', icon: FileVideoCamera},
  {href: paths.contentStyles, label: 'Content styles', icon: Layers},
  {href: paths.settings, label: 'Settings', icon: Settings},
];

/** The nav item a path belongs to (its own page or one below it). */
export function navItemFor(pathname: string) {
  return navItems.find(item => pathname === item.href || pathname.startsWith(item.href + '/'));
}
