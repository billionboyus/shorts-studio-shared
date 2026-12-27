'use client';
/**
 * Previews: drafts, work files and sources grouped by folder. Watch opens the pop-up player; tick
 * files or whole folders, or use Quick select (older than a week, folders that already have a
 * final, everything), then move them to the Library or to the Trash.
 */
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {FileVideoCamera, FolderOpen, Play, Trash} from 'lucide-react';
import {LibraryDialogs, type LibraryDialog} from '@/components/library/LibraryDialogs';
import {VideoPopup} from '@/components/library/VideoPopup';
import {VideoThumb} from '@/components/library/VideoThumb';
import {revealVideos, videoAction} from '@/components/library/library-api';
import {ApiButton} from '@/components/ui/ApiButton';
import {EmptyState} from '@/components/ui/EmptyState';
import {formatBytes, formatDuration, formatQuality, formatRelative} from '@/lib/format';
import type {LibraryVideoSummary, PreviewGroup} from '@/types';

const WEEK = 7 * 24 * 3600_000;

export function PreviewGroups({groups, now}: {groups: PreviewGroup[]; now: number}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [playing, setPlaying] = useState<LibraryVideoSummary | null>(null);
  const [dialog, setDialog] = useState<LibraryDialog>(null);
  const all = groups.flatMap(group => group.videos);
  const picked = all.filter(video => selected.has(video.id));
  const pickedSize = picked.reduce((sum, video) => sum + video.size, 0);

  const setMany = (ids: string[], on: boolean) => {
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    setSelected(next);
  };
  const done = () => {
    setDialog(null);
    setSelected(new Set());
    router.refresh();
  };

  if (!groups.length)
    return (
      <EmptyState
        large
        icon={FileVideoCamera}
        title="No previews"
        text="Drafts and work files in channel-shorts/videos show up here."
      />
    );

  return (
    <div className="stack">
      <div className="toolbar-panel">
        <label className="check">
          <input
            type="checkbox"
            checked={picked.length === all.length}
            onChange={() =>
              setMany(
                all.map(video => video.id),
                picked.length !== all.length,
              )
            }
          />
          Select all {all.length}
        </label>
        <span className="small muted">Quick select:</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setSelected(
              new Set(
                all
                  .filter(video => now - Date.parse(video.modifiedAt) > WEEK)
                  .map(video => video.id),
              ),
            )
          }
        >
          Older than a week
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setSelected(
              new Set(
                groups
                  .filter(group => group.hasFinal)
                  .flatMap(group => group.videos.map(video => video.id)),
              ),
            )
          }
        >
          Folders with a final
        </button>
      </div>
      {picked.length > 0 && (
        <div className="selection-bar" role="region" aria-label="Selected previews">
          <strong>
            {picked.length} selected <span className="muted">· {formatBytes(pickedSize)}</span>
          </strong>
          <div className="row row-wrap">
            <ApiButton
              className="btn btn-secondary btn-sm"
              action={() =>
                videoAction(
                  picked.map(video => video.id),
                  'final',
                )
              }
              onDone={done}
            >
              Move to Library
            </ApiButton>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => setDialog({kind: 'trash', videos: picked})}
            >
              <Trash size={14} aria-hidden="true" />
              Delete files
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </button>
          </div>
        </div>
      )}
      {groups.map(group => {
        const ids = group.videos.map(video => video.id);
        const allOn = ids.every(id => selected.has(id));
        const size = group.videos.reduce((sum, video) => sum + video.size, 0);
        return (
          <section key={group.folder} className="panel">
            <header className="panel-header">
              <div className="stack-xs">
                <h2 className="panel-title">{group.folder.split('/').pop()}</h2>
                <small className="muted mono truncate">{group.folder}</small>
              </div>
              <span className="small muted">
                {group.videos.length} {group.videos.length === 1 ? 'file' : 'files'} ·{' '}
                {formatBytes(size)}
              </span>
            </header>
            <table className="table media-table">
              <thead>
                <tr>
                  <th className="cell-check">
                    <input
                      type="checkbox"
                      checked={allOn}
                      onChange={() => setMany(ids, !allOn)}
                      aria-label={`Select every file in ${group.folder}`}
                    />
                  </th>
                  <th>Video</th>
                  <th className="hide-mobile cell-status">Status</th>
                  <th className="cell-actions cell-actions-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {group.videos.map(video => (
                  <tr
                    key={video.id}
                    className={selected.has(video.id) ? 'row-selected' : undefined}
                  >
                    <td className="cell-check">
                      <input
                        type="checkbox"
                        checked={selected.has(video.id)}
                        onChange={() => setMany([video.id], !selected.has(video.id))}
                        aria-label={`Select ${video.name}`}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="media-cell"
                        onClick={() => setPlaying(video)}
                      >
                        <VideoThumb video={video} />
                        <span className="media-copy">
                          <strong className="truncate">{video.name}</strong>
                          <small className="truncate">
                            <span className="file-kind file-kind-draft">Draft</span>
                            {[
                              video.duration !== null ? formatDuration(video.duration) : '',
                              formatQuality(video.width, video.height),
                              formatBytes(video.size),
                              formatRelative(video.modifiedAt, now),
                            ]
                              .filter(Boolean)
                              .map(part => ` · ${part}`)}
                          </small>
                        </span>
                      </button>
                    </td>
                    <td className="hide-mobile cell-status">
                      <span className="badge badge-plain">
                        {group.hasFinal ? 'Has a final' : 'No final yet'}
                      </span>
                    </td>
                    <td className="cell-actions cell-actions-wide">
                      <div className="row row-end">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setPlaying(video)}
                        >
                          <Play size={14} aria-hidden="true" />
                          Watch
                        </button>
                        <ApiButton
                          className="btn btn-secondary btn-icon"
                          aria-label="Show in Finder"
                          title="Show in Finder"
                          action={() => revealVideos([video.id])}
                        >
                          <FolderOpen size={15} aria-hidden="true" />
                        </ApiButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
      <VideoPopup video={playing} onClose={() => setPlaying(null)} />
      <LibraryDialogs
        dialog={dialog}
        buckets={[]}
        postedChannels={[]}
        channels={[]}
        onClose={() => setDialog(null)}
        onDone={done}
      />
    </div>
  );
}
