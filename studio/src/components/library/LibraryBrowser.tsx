'use client';
/**
 * The Library's video table (10, 20 or 50 a page) under one toolbar: posting-status tabs, then
 * search, format and sort. Used for every final (the Library) or one bucket's (a bucket's page).
 * Clicking a video opens the pop-up player, with Previous and Next through the filtered list.
 * Ticked videos get the selection bar. After any change the page's server data is refreshed.
 */
import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clapperboard,
  Clock,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import {EmptyState} from '@/components/ui/EmptyState';
import {formatBytes} from '@/lib/format';
import type {LibraryVideoSummary, LibraryView} from '@/types';
import {LibraryDialogs, type LibraryDialog} from './LibraryDialogs';
import {LibraryRow} from './LibraryRow';
import {SelectionBar} from './SelectionBar';
import {VideoPopup} from './VideoPopup';

type Status = 'all' | 'not-posted' | 'posted' | 'archived';
type Format = 'all' | 'short' | 'long';
/** "all", "none" (in no bucket) or a bucket id. */
type BucketFilter = string;
const PAGE_SIZES = [10, 20, 50];

type Filter = {
  bucket: BucketFilter;
  status: Status;
  format: Format;
  /** A channel name it was marked as posted on, or 'all'. */
  channel: string;
  search: string;
};

/** Status tabs: All (every video not archived), then one per posting status. */
const STATUSES: [Status, string, LucideIcon][] = [
  ['all', 'All', LayoutGrid],
  ['not-posted', 'Not posted', Clock],
  ['posted', 'Posted', CircleCheck],
  ['archived', 'Archived', Archive],
];

/** When it went out (uploaded or marked posted), for "Recently posted"; '' when it hasn't. */
function postedTime(video: LibraryVideoSummary) {
  if (video.posting.status === 'posted') return video.posting.at ?? '';
  if (video.posting.status === 'uploaded') return video.posting.publishAt ?? video.modifiedAt;
  return '';
}

/** Every way to sort, the same set the classic Studio has. */
const SORTS = {
  newest: {label: 'Newest render', compare: (a, b) => b.modifiedAt.localeCompare(a.modifiedAt)},
  oldest: {label: 'Oldest render', compare: (a, b) => a.modifiedAt.localeCompare(b.modifiedAt)},
  title: {label: 'Title A–Z', compare: (a, b) => a.title.localeCompare(b.title)},
  longest: {label: 'Longest', compare: (a, b) => (b.duration ?? 0) - (a.duration ?? 0)},
  shortest: {label: 'Shortest', compare: (a, b) => (a.duration ?? 0) - (b.duration ?? 0)},
  largest: {label: 'Largest file', compare: (a, b) => b.size - a.size},
  smallest: {label: 'Smallest file', compare: (a, b) => a.size - b.size},
  posted: {
    label: 'Recently posted',
    compare: (a, b) =>
      postedTime(b).localeCompare(postedTime(a)) || b.modifiedAt.localeCompare(a.modifiedAt),
  },
  project: {
    label: 'Project folder',
    compare: (a, b) => a.folder.localeCompare(b.folder) || b.modifiedAt.localeCompare(a.modifiedAt),
  },
} satisfies Record<
  string,
  {label: string; compare: (a: LibraryVideoSummary, b: LibraryVideoSummary) => number}
>;
type Sort = keyof typeof SORTS;

const inBucket = (video: LibraryVideoSummary, bucket: BucketFilter) =>
  bucket === 'all' || (bucket === 'none' ? !video.bucketId : video.bucketId === bucket);

const hasStatus = (video: LibraryVideoSummary, status: Status) => {
  if (video.archived !== (status === 'archived')) return false;
  if (status === 'posted') return video.posting.status !== 'not-posted';
  if (status === 'not-posted') return video.posting.status === 'not-posted';
  return true;
};

function matches(video: LibraryVideoSummary, filter: Filter) {
  if (!inBucket(video, filter.bucket) || !hasStatus(video, filter.status)) return false;
  if (filter.format !== 'all' && video.format !== filter.format) return false;
  if (
    filter.channel !== 'all' &&
    !(video.posting.status === 'posted' && video.posting.channel === filter.channel)
  )
    return false;
  const search = filter.search.trim().toLowerCase();
  return !search || `${video.title} ${video.name} ${video.folder}`.toLowerCase().includes(search);
}

export function LibraryBrowser({
  view,
  bucket: bucketFilter = 'all',
}: {
  view: LibraryView;
  /** Only this bucket's finals ('none': those in no bucket); every final when left out. */
  bucket?: BucketFilter;
}) {
  const router = useRouter();
  const [rest, setRest] = useState<Omit<Filter, 'bucket'>>({
    status: 'all',
    format: 'all',
    channel: 'all',
    search: '',
  });
  const filter: Filter = {...rest, bucket: bucketFilter};
  const [sort, setSort] = useState<Sort>('newest');
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<LibraryDialog>(null);

  const list = useMemo(
    () => view.videos.filter(video => matches(video, filter)).sort(SORTS[sort].compare),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filter is rebuilt from rest + bucket
    [view.videos, rest, bucketFilter, sort],
  );
  // The status tabs count what the other filters (bucket, format, channel, search) leave.
  const counts = useMemo(() => {
    const scoped = view.videos.filter(video => matches(video, {...filter, status: 'all'}));
    const archived = view.videos.filter(video =>
      matches(video, {...filter, status: 'archived'}),
    ).length;
    return Object.fromEntries(
      STATUSES.map(([status]) => [
        status,
        status === 'archived' ? archived : scoped.filter(video => hasStatus(video, status)).length,
      ]),
    ) as Record<Status, number>;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filter is rebuilt from rest + bucket
  }, [view.videos, rest, bucketFilter]);
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const pageIndex = Math.min(page, pages - 1);
  const shown = list.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  const playing = view.videos.find(video => video.id === playingId) ?? null;
  const selectedVideos = view.videos.filter(video => selected.has(video.id));
  const heading = filter.bucket === 'all' ? 'All videos' : 'Videos';

  // A filter change goes back to the first page.
  const update = (change: Partial<Omit<Filter, 'bucket'>>) => {
    setRest({...rest, ...change});
    setPage(0);
  };
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  const allShown = shown.length > 0 && shown.every(video => selected.has(video.id));
  const toggleShown = () => {
    const next = new Set(selected);
    for (const video of shown) {
      if (allShown) next.delete(video.id);
      else next.add(video.id);
    }
    setSelected(next);
  };
  const refresh = () => router.refresh();
  const finish = () => {
    setDialog(null);
    setSelected(new Set());
    refresh();
  };

  if (!view.videos.length)
    return (
      <EmptyState
        large
        icon={Clapperboard}
        title="No final renders yet"
        text="Renders in channel-shorts/out and channel-shorts/reviews show up here by themselves."
      />
    );

  return (
    <div className="stack">
      <div className="library-toolbar">
        <div className="bucket-tabs" role="group" aria-label="Posting status">
          {STATUSES.map(([status, label, Icon]) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter.status === status}
              className={`bucket-tab${filter.status === status ? ' bucket-tab-active' : ''}`}
              onClick={() => update({status})}
            >
              <Icon size={14} aria-hidden="true" />
              {label}
              <span className="bucket-count">{counts[status]}</span>
            </button>
          ))}
        </div>
        <div className="filters toolbar-filters">
          <label className="field field-grow">
            <span className="field-label">Search</span>
            <input
              className="input"
              type="search"
              value={filter.search}
              onChange={event => update({search: event.target.value})}
              placeholder="Title or filename"
            />
          </label>
          <label className="field">
            <span className="field-label">Format</span>
            <select
              className="select"
              value={filter.format}
              onChange={event => update({format: event.target.value as Format})}
            >
              <option value="all">Any format</option>
              <option value="short">Shorts</option>
              <option value="long">Long-form</option>
            </select>
          </label>
          {view.postedChannels.length > 0 && (
            <label className="field">
              <span className="field-label">Posted on</span>
              <select
                className="select"
                value={filter.channel}
                onChange={event => update({channel: event.target.value})}
              >
                <option value="all">Any channel</option>
                {view.postedChannels.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span className="field-label">Sort</span>
            <select
              className="select"
              value={sort}
              onChange={event => {
                setSort(event.target.value as Sort);
                setPage(0);
              }}
            >
              {Object.entries(SORTS).map(([key, option]) => (
                <option key={key} value={key}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {selectedVideos.length > 0 && (
        <SelectionBar
          videos={selectedVideos}
          onDialog={setDialog}
          onClear={() => setSelected(new Set())}
          onChanged={refresh}
        />
      )}
      <section className="panel">
        <header className="panel-header">
          <h2 className="panel-title">{heading}</h2>
          <span className="small muted">
            {list.length} {list.length === 1 ? 'file' : 'files'} ·{' '}
            {formatBytes(list.reduce((sum, video) => sum + video.size, 0))}
          </span>
        </header>
        {shown.length ? (
          <div className="table-scroll">
            <table className="table media-table">
              <thead>
                <tr>
                  <th className="cell-check">
                    <input
                      type="checkbox"
                      checked={allShown}
                      onChange={toggleShown}
                      aria-label="Select this page"
                    />
                  </th>
                  <th>Video</th>
                  <th className="hide-mobile cell-status">Status</th>
                  <th className="cell-actions cell-actions-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(video => (
                  <LibraryRow
                    key={video.id}
                    video={video}
                    channel={view.channels.find(item => item.id === view.channelFor[video.id])}
                    selected={selected.has(video.id)}
                    onToggle={() => toggle(video.id)}
                    onPlay={() => setPlayingId(video.id)}
                    onDialog={setDialog}
                    onChanged={refresh}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel-body muted">No videos match these filters.</p>
        )}
        <div className="pager">
          <label className="pager-size">
            Per page
            <select
              className="select select-sm"
              value={pageSize}
              onChange={event => {
                setPageSize(Number(event.target.value));
                setPage(0);
              }}
            >
              {PAGE_SIZES.map(size => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              aria-label="Previous page"
              disabled={pageIndex === 0}
              onClick={() => setPage(pageIndex - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span className="small tabular">
              {pageIndex + 1} of {pages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              aria-label="Next page"
              disabled={pageIndex >= pages - 1}
              onClick={() => setPage(pageIndex + 1)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
      <VideoPopup
        video={playing}
        onClose={() => setPlayingId(null)}
        onDialog={next => {
          setPlayingId(null);
          setDialog(next);
        }}
      />
      <LibraryDialogs
        dialog={dialog}
        buckets={view.buckets}
        postedChannels={view.postedChannels}
        channels={view.channels}
        onClose={() => setDialog(null)}
        onDone={finish}
      />
    </div>
  );
}
