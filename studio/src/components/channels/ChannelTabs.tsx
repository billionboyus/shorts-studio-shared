'use client';
/** The tabs between a channel's pages (uploads and plans, analytics, settings), with the current one marked. */
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {BarChart3, LayoutList, Settings} from 'lucide-react';
import {paths} from '@/lib/paths';

export function ChannelTabs({channelId}: {channelId: string}) {
  const pathname = usePathname();
  const tabs = [
    {href: paths.channel(channelId), label: 'Uploads & plans', icon: LayoutList},
    {href: paths.channelAnalytics(channelId), label: 'Analytics', icon: BarChart3},
    {href: paths.channelSettings(channelId), label: 'Settings', icon: Settings},
  ];
  return (
    <nav className="tabs" aria-label="Channel">
      {tabs.map(({href, label, icon: Icon}) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={`tab${active ? ' tab-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon size={15} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
