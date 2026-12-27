'use client';
/**
 * One video's actions for the Library row's "…" menu: bucket, posted, reschedule or delete
 * from YouTube (a scheduled upload), copy, archive and delete.
 * Playing (click the poster or title), Upload and Show in Finder have their own controls on the
 * row. Also returns `reveal` (for the row's Finder button) and the last action's error.
 */
import {
  Archive,
  CalendarClock,
  ArchiveArrowUp,
  CalendarX,
  ClipboardCopy,
  FileText,
  FolderInput,
  Send,
  Trash,
  Undo2,
} from 'lucide-react';
import type {MenuAction} from '@/components/ui/DropdownMenu';
import {useAction} from '@/hooks/useAction';
import type {LibraryVideoSummary} from '@/types';
import type {LibraryDialog} from './LibraryDialogs';
import {revealVideos, videoAction} from './library-api';

export function useVideoMenu(
  video: LibraryVideoSummary,
  {
    onDialog,
    onChanged,
  }: {
    onDialog: (dialog: LibraryDialog) => void;
    onChanged: () => void;
  },
) {
  const {run, error} = useAction();
  const act = (work: () => Promise<unknown>, refresh = true) =>
    void run(work).then(ok => ok !== undefined && refresh && onChanged());
  const ids = [video.id];
  const reveal = () => act(() => revealVideos(ids), false);
  // A scheduled upload can be moved or deleted; the server refuses one that has already gone live.
  const scheduled = video.posting.status === 'uploaded' && video.posting.scheduled;
  const items: MenuAction[] = [
    ...(scheduled
      ? [
          {
            label: 'Reschedule…',
            icon: CalendarClock,
            onSelect: () => onDialog({kind: 'reschedule', videos: [video]}),
          },
          {
            label: 'Delete from YouTube…',
            icon: CalendarX,
            danger: true,
            onSelect: () => onDialog({kind: 'unupload', videos: [video]}),
          },
        ]
      : []),
    {
      label: 'Move to bucket…',
      icon: FolderInput,
      onSelect: () => onDialog({kind: 'bucket', videos: [video]}),
    },
    video.posting.status === 'posted'
      ? {
          label: 'Undo “posted”',
          icon: Undo2,
          onSelect: () => act(() => videoAction(ids, 'unposted')),
        }
      : {
          label: 'Mark as posted…',
          icon: Send,
          onSelect: () => onDialog({kind: 'posted', videos: [video]}),
        },
    {
      label: 'Copy file path',
      icon: ClipboardCopy,
      divider: true,
      onSelect: () => act(() => navigator.clipboard.writeText(video.path), false),
    },
    {
      label: 'Copy title and description',
      icon: FileText,
      onSelect: () => onDialog({kind: 'essentials', videos: [video]}),
    },
    video.archived
      ? {
          label: 'Restore',
          icon: ArchiveArrowUp,
          divider: true,
          onSelect: () => act(() => videoAction(ids, 'restore')),
        }
      : {
          label: 'Archive',
          icon: Archive,
          divider: true,
          onSelect: () => act(() => videoAction(ids, 'archive')),
        },
    {
      label: 'Delete…',
      icon: Trash,
      danger: true,
      onSelect: () => onDialog({kind: 'trash', videos: [video]}),
    },
  ];
  return {items, error, reveal, act};
}
