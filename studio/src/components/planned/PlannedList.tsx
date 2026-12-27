'use client';
/**
 * Planned videos with where each stands. An unlinked plan can be linked to one of the channel's
 * uploads (a same-title upload is offered as a one-click suggestion); a linked one can be
 * unlinked; any can be deleted. `uploads` (the channel page) enables choosing any upload.
 */
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ListTodo, Link2, Trash2, Unlink} from 'lucide-react';
import {ApiButton} from '@/components/ui/ApiButton';
import {ConfirmButton} from '@/components/ui/ConfirmButton';
import {EmptyState} from '@/components/ui/EmptyState';
import {StateBadge} from '@/components/videos/StateBadge';
import {useAction} from '@/hooks/useAction';
import {apiRequest} from '@/lib/api-client';
import {formatDay} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {PlannedVideoSummary, VideoSummary} from '@/types';
import {NewTabLink} from '@/components/ui/NewTabLink';

export function PlannedList({
  planned,
  uploads,
  showChannel = false,
  empty,
  emptyText,
}: {
  planned: PlannedVideoSummary[];
  uploads?: VideoSummary[];
  showChannel?: boolean;
  empty: string;
  emptyText?: string;
}) {
  const router = useRouter();
  const refresh = () => router.refresh();
  const linkedIds = new Set(planned.map(plan => plan.video?.id).filter(Boolean));
  const free = (uploads ?? []).filter(video => !linkedIds.has(video.id));
  if (!planned.length) return <EmptyState icon={ListTodo} title={empty} text={emptyText} />;

  return (
    <ul className="list">
      {planned.map(plan => (
        <li key={plan.id} className="list-item list-item-wrap">
          <div className="list-text">
            <span className="list-title truncate">{plan.title}</span>
            <span className="list-meta">
              {showChannel && (
                <Link className="text-link" href={paths.channel(plan.channelId)}>
                  {plan.channelName}
                </Link>
              )}
              <span className={showChannel ? 'list-meta-dot' : undefined}>
                Due {formatDay(plan.targetDate)}
              </span>
              {plan.video && (
                <NewTabLink
                  className="text-link list-meta-dot truncate"
                  href={plan.video.url}
                  iconSize={12}
                >
                  {plan.video.title || 'Open on YouTube'}
                </NewTabLink>
              )}
            </span>
          </div>
          <StateBadge state={plan.state} />
          <div className="planned-actions">
            {plan.suggestion && (
              <ApiButton
                className="btn btn-secondary btn-sm"
                busyLabel="Linking…"
                title={`Link to “${plan.suggestion.title}”`}
                action={() =>
                  apiRequest(`planned/${plan.id}/link`, {body: {videoId: plan.suggestion!.id}})
                }
                onDone={refresh}
              >
                <Link2 size={14} aria-hidden="true" />
                Link match
              </ApiButton>
            )}
            {!plan.video && plan.state !== 'linked' && uploads && free.length > 0 && (
              <LinkPicker planId={plan.id} uploads={free} onDone={refresh} />
            )}
            {(plan.video || plan.state === 'linked') && (
              <ApiButton
                className="btn btn-secondary btn-sm"
                busyLabel="Unlinking…"
                action={() => apiRequest(`planned/${plan.id}/link`, {body: {videoId: null}})}
                onDone={refresh}
              >
                <Unlink size={14} aria-hidden="true" />
                Unlink
              </ApiButton>
            )}
            <ConfirmButton
              className="icon-button"
              label={<Trash2 size={15} aria-hidden="true" />}
              ariaLabel="Delete planned video"
              question="Delete this planned video?"
              confirmLabel="Delete"
              action={() => apiRequest(`planned/${plan.id}/delete`, {body: {}})}
              onDone={refresh}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A select of the channel's unlinked uploads; choosing one links the plan to it. */
function LinkPicker({
  planId,
  uploads,
  onDone,
}: {
  planId: string;
  uploads: VideoSummary[];
  onDone: () => void;
}) {
  const {run, busy, error} = useAction();
  const link = async (videoId: string) => {
    if (!videoId) return;
    const ok = await run(() => apiRequest(`planned/${planId}/link`, {body: {videoId}}));
    if (ok) onDone();
  };
  return (
    <>
      <select
        className="select select-sm"
        aria-label="Link to an upload"
        disabled={busy}
        value=""
        onChange={event => void link(event.target.value)}
      >
        <option value="">{busy ? 'Linking…' : 'Link to upload…'}</option>
        {uploads.map(video => (
          <option key={video.id} value={video.id}>
            {video.title || video.id}
          </option>
        ))}
      </select>
      {error && (
        <span className="form-error" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
