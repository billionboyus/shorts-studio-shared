'use client';
/**
 * The Library's action windows, for one video (from its menu) or several (from the selection bar):
 * move to a bucket, mark as posted to a channel, copy title and description ("Export essentials"),
 * upload one video to YouTube, move or delete a scheduled upload on YouTube, and move to the Trash. `dialog` says which is open; `onDone` refreshes the page after a change.
 */
import {useState} from 'react';
import {Check, Copy, ExternalLink} from 'lucide-react';
import {ChannelPicker} from '@/components/channels/ChannelPicker';
import {channelNamed} from '@/lib/channel-match';
import {Modal} from '@/components/ui/Modal';
import {useAction} from '@/hooks/useAction';
import {formatBytes} from '@/lib/format';
import type {LibraryBucketSummary, LibraryVideoSummary, LibraryView} from '@/types';
import {
  deleteUpload,
  essentialsText,
  rescheduleVideo,
  uploadToYouTube,
  videoAction,
  type UploadForm,
} from './library-api';
import {NewTabLink} from '@/components/ui/NewTabLink';

export type LibraryDialog = {
  kind: 'bucket' | 'posted' | 'essentials' | 'upload' | 'reschedule' | 'unupload' | 'trash';
  videos: LibraryVideoSummary[];
} | null;

const countText = (videos: LibraryVideoSummary[]) =>
  videos.length === 1 ? videos[0].title : `${videos.length} videos`;

export function LibraryDialogs({
  dialog,
  buckets,
  postedChannels,
  channels,
  onClose,
  onDone,
}: {
  dialog: LibraryDialog;
  buckets: LibraryBucketSummary[];
  postedChannels: string[];
  channels: LibraryView['channels'];
  onClose: () => void;
  onDone: () => void;
}) {
  // Each window gets fresh state when it opens for other videos.
  const key = dialog ? `${dialog.kind}:${dialog.videos.map(video => video.id).join(',')}` : 'none';
  const props = {videos: dialog?.videos ?? [], onClose, onDone};
  return (
    <>
      <BucketWindow key={`b${key}`} open={dialog?.kind === 'bucket'} buckets={buckets} {...props} />
      <PostedWindow
        key={`p${key}`}
        open={dialog?.kind === 'posted'}
        postedChannels={postedChannels}
        {...props}
      />
      <EssentialsWindow key={`e${key}`} open={dialog?.kind === 'essentials'} {...props} />
      <UploadWindow
        key={`u${key}`}
        open={dialog?.kind === 'upload'}
        channels={channels}
        {...props}
      />
      <RescheduleWindow key={`r${key}`} open={dialog?.kind === 'reschedule'} {...props} />
      <UnuploadWindow key={`d${key}`} open={dialog?.kind === 'unupload'} {...props} />
      <TrashWindow key={`t${key}`} open={dialog?.kind === 'trash'} {...props} />
    </>
  );
}

type WindowProps = {
  open: boolean;
  videos: LibraryVideoSummary[];
  onClose: () => void;
  onDone: () => void;
};

/** Footer buttons: Cancel and the action, with the action's error beside them. */
function Buttons({
  label,
  busyLabel,
  busy,
  error,
  danger,
  disabled,
  onClose,
}: {
  label: string;
  busyLabel: string;
  busy: boolean;
  error: string;
  danger?: boolean;
  disabled?: boolean;
  onClose: () => void;
}) {
  return (
    <>
      <span className="form-error" role="alert">
        {error}
      </span>
      <div className="row">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          form="library-dialog-form"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          disabled={busy || disabled}
        >
          {busy ? busyLabel : label}
        </button>
      </div>
    </>
  );
}

function BucketWindow({
  open,
  videos,
  buckets,
  onClose,
  onDone,
}: WindowProps & {buckets: LibraryBucketSummary[]}) {
  const [bucketId, setBucketId] = useState(videos.length === 1 ? (videos[0].bucketId ?? '') : '');
  const {run, busy, error} = useAction();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      await run(() =>
        videoAction(
          videos.map(video => video.id),
          'bucket',
          {bucketId: bucketId || null},
        ),
      )
    )
      onDone();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Move to bucket"
      description={countText(videos)}
      footer={
        <Buttons label="Move" busyLabel="Moving…" busy={busy} error={error} onClose={onClose} />
      }
    >
      <form id="library-dialog-form" onSubmit={event => void submit(event)}>
        <label className="field">
          <span className="field-label">Bucket</span>
          <select
            className="select"
            value={bucketId}
            onChange={event => setBucketId(event.target.value)}
          >
            <option value="">No bucket</option>
            {buckets.map(bucket => (
              <option key={bucket.id} value={bucket.id}>
                {bucket.name}
              </option>
            ))}
          </select>
          {!buckets.length && (
            <span className="field-hint">Add a bucket from the tabs above the list.</span>
          )}
        </label>
      </form>
    </Modal>
  );
}

function PostedWindow({
  open,
  videos,
  postedChannels,
  onClose,
  onDone,
}: WindowProps & {postedChannels: string[]}) {
  const [channel, setChannel] = useState(postedChannels[0] ?? '');
  const {run, busy, error} = useAction();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      await run(() =>
        videoAction(
          videos.map(video => video.id),
          'posted',
          {channel},
        ),
      )
    )
      onDone();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mark as posted"
      description={`${countText(videos)}: posted by hand, for example from your phone.`}
      footer={
        <Buttons
          label="Mark as posted"
          busyLabel="Saving…"
          busy={busy}
          error={error}
          disabled={!channel.trim()}
          onClose={onClose}
        />
      }
    >
      <form id="library-dialog-form" onSubmit={event => void submit(event)}>
        <label className="field">
          <span className="field-label">Channel</span>
          <input
            className="input"
            list="posted-channels"
            value={channel}
            onChange={event => setChannel(event.target.value)}
            placeholder="Channel name"
            maxLength={80}
            required
            autoFocus
          />
          <datalist id="posted-channels">
            {postedChannels.map(name => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
      </form>
    </Modal>
  );
}

function EssentialsWindow({open, videos, onClose}: WindowProps) {
  const [text, setText] = useState(() => essentialsText(videos));
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Copy title and description"
      description={countText(videos)}
      footer={
        <>
          <span />
          <button type="button" className="btn btn-primary" onClick={() => void copy()}>
            {copied ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy all'}
          </button>
        </>
      }
    >
      <textarea
        className="input textarea-tall"
        value={text}
        onChange={event => setText(event.target.value)}
        aria-label="Title and description"
      />
    </Modal>
  );
}

function TrashWindow({open, videos, onClose, onDone}: WindowProps) {
  const {run, busy, error} = useAction();
  const size = videos.reduce((sum, video) => sum + video.size, 0);
  const unposted = videos.filter(video => video.posting.status === 'not-posted').length;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (
      await run(() =>
        videoAction(
          videos.map(video => video.id),
          'trash',
        ),
      )
    )
      onDone();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Move to Trash"
      description={`${videos.length === 1 ? '1 file' : `${videos.length} files`} · ${formatBytes(size)}. You can put them back from the Trash in Finder.`}
      footer={
        <Buttons
          label="Move to Trash"
          busyLabel="Moving…"
          busy={busy}
          error={error}
          danger
          onClose={onClose}
        />
      }
    >
      <form id="library-dialog-form" className="stack-sm" onSubmit={event => void submit(event)}>
        {unposted > 0 && (
          <p className="form-warning">
            {unposted === 1 && videos.length === 1
              ? 'This video hasn’t been posted anywhere.'
              : `${unposted} of these haven’t been posted anywhere.`}
          </p>
        )}
        <ul className="file-list">
          {videos.map(video => (
            <li key={video.id} className="truncate">
              {video.folder}/{video.name}
            </li>
          ))}
        </ul>
      </form>
    </Modal>
  );
}

/** A datetime-local value ("2026-12-09T18:00") as an ISO time, or null when empty. */
const isoOf = (local: string) => (local ? new Date(local).toISOString() : null);

/** An ISO time as a datetime-local value in the browser's time zone ("2026-12-15T12:30"). */
function localOf(iso: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** Move a scheduled upload to a new go-live time (it stays private until then). */
function RescheduleWindow({open, videos, onClose, onDone}: WindowProps) {
  const video = videos[0];
  const current = video?.posting.status === 'uploaded' ? video.posting.publishAt : null;
  const [at, setAt] = useState(localOf(current));
  const {run, busy, error} = useAction();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const publishAt = isoOf(at);
    if (!video || !publishAt) return;
    if (await run(() => rescheduleVideo(video.id, publishAt))) onDone();
  };
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Reschedule on YouTube"
      description={video?.title}
      footer={
        <Buttons
          label="Reschedule"
          busyLabel="Moving…"
          busy={busy}
          error={error}
          disabled={!at || at === localOf(current)}
          onClose={onClose}
        />
      }
    >
      <form id="library-dialog-form" className="stack-sm" onSubmit={event => void submit(event)}>
        <label className="field">
          <span className="field-label">Goes live</span>
          <input
            className="input"
            type="datetime-local"
            value={at}
            onChange={event => setAt(event.target.value)}
          />
          <span className="field-hint">
            It stays private until then. Pick a time at least 15 minutes from now.
          </span>
        </label>
      </form>
    </Modal>
  );
}

/** Delete a scheduled upload from YouTube for good; the file stays in the Library. */
export function UnuploadWindow({
  open,
  videos,
  onClose,
  onDone,
}: Omit<WindowProps, 'videos'> & {videos: Pick<LibraryVideoSummary, 'id' | 'title'>[]}) {
  const video = videos[0];
  const {run, busy, error} = useAction();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (video && (await run(() => deleteUpload(video.id)))) onDone();
  };
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Delete from YouTube"
      description={video?.title}
      footer={
        <Buttons
          label="Delete for good"
          busyLabel="Deleting…"
          busy={busy}
          error={error}
          danger
          onClose={onClose}
        />
      }
    >
      <form id="library-dialog-form" className="stack-sm" onSubmit={event => void submit(event)}>
        <p className="form-warning">
          This deletes the scheduled video from YouTube and can’t be undone. Only a video that
          hasn’t gone live yet can be deleted here.
        </p>
        <p className="small">The file stays in the Library, shown as not posted.</p>
      </form>
    </Modal>
  );
}

/** Upload one video to a full-access channel, with its title, description, tags and schedule. */
/** How many hashtags the description has, against the 7–12 every Short should carry. */
function hashtagHint(description: string) {
  const count = new Set(description.match(/#[\p{L}\p{N}_]+/gu) ?? []).size;
  const aim = count >= 7 && count <= 12 ? '' : ' (aim for 7–12)';
  return `${count} hashtag${count === 1 ? '' : 's'}${aim}.`;
}

function UploadWindow({
  open,
  videos,
  channels,
  onClose,
  onDone,
}: WindowProps & {channels: LibraryView['channels']}) {
  const video = videos[0];
  const uploadable = channels.filter(channel => channel.access === 'full');
  const [form, setForm] = useState({
    channelId: (channelNamed(uploadable, video?.channel ?? '') ?? uploadable[0])?.id ?? '',
    title: video?.title.slice(0, 100) ?? '',
    description: video?.description ?? '',
    tags: video?.tags.join(', ') ?? '',
    privacy: 'private' as UploadForm['privacy'],
    publishAt: '',
  });
  const [done, setDone] = useState<{url: string} | null>(null);
  const {run, busy, error} = useAction();
  const set = (field: keyof typeof form) => (event: {target: {value: string}}) =>
    setForm(current => ({...current, [field]: event.target.value}));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!video) return;
    const result = await run(() =>
      uploadToYouTube(video.id, {
        channelId: form.channelId,
        title: form.title,
        description: form.description,
        tags: form.tags
          .split(',')
          .map(tag => tag.trim())
          .filter(Boolean),
        privacy: form.privacy,
        publishAt: isoOf(form.publishAt),
      }),
    );
    if (result) setDone(result);
  };
  if (done)
    return (
      <Modal
        open={open}
        onClose={onDone}
        title="Uploaded to YouTube"
        description={video?.title}
        footer={
          <>
            <NewTabLink className="btn btn-secondary" href={done.url} icon={ExternalLink}>
              Open on YouTube
            </NewTabLink>
            <button type="button" className="btn btn-primary" onClick={onDone}>
              Done
            </button>
          </>
        }
      >
        <p className="small">
          YouTube is processing it now. It shows as uploaded in the Library and on Uploads.
        </p>
      </Modal>
    );
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      size="lg"
      title="Upload to YouTube"
      description={video ? `${video.name} · ${formatBytes(video.size)}` : ''}
      footer={
        <Buttons
          label={form.publishAt ? 'Upload and schedule' : 'Upload'}
          busyLabel="Uploading… keep this window open"
          busy={busy}
          error={error}
          disabled={!form.channelId || !form.title.trim()}
          onClose={onClose}
        />
      }
    >
      <form id="library-dialog-form" className="stack-sm" onSubmit={event => void submit(event)}>
        {/* A div, not a label: a label would pass clicks in the open list back to the button. */}
        <div className="field">
          <span className="field-label">Channel</span>
          <ChannelPicker
            label="Channel"
            channels={uploadable}
            value={form.channelId}
            onChange={channelId => setForm(current => ({...current, channelId}))}
          />
          {!uploadable.length && (
            <span className="form-warning">
              No channel can take uploads yet. Connect a channel again from Channels to give Studio
              full access.
            </span>
          )}
        </div>
        <label className="field">
          <span className="field-label">Title</span>
          <input className="input" maxLength={100} value={form.title} onChange={set('title')} />
          <span className="field-hint">{form.title.length}/100</span>
        </label>
        <label className="field">
          <span className="field-label">Description</span>
          <textarea
            className="input textarea"
            maxLength={5000}
            value={form.description}
            onChange={set('description')}
          />
          <span className="field-hint">
            {hashtagHint(form.description)} The disclaimer stays at the bottom, after the hashtags.
          </span>
        </label>
        <label className="field">
          <span className="field-label">Tags</span>
          <input
            className="input"
            value={form.tags}
            onChange={set('tags')}
            placeholder="marvel, thor, shorts"
          />
          <span className="field-hint">Separate tags with commas.</span>
        </label>
        <div className="form-row">
          <label className="field field-grow">
            <span className="field-label">Visibility</span>
            <select
              className="select"
              value={form.publishAt ? 'private' : form.privacy}
              disabled={!!form.publishAt}
              onChange={set('privacy')}
            >
              <option value="private">Private</option>
              <option value="unlisted">Unlisted</option>
              <option value="public">Public</option>
            </select>
          </label>
          <label className="field field-grow">
            <span className="field-label">Schedule (optional)</span>
            <input
              className="input"
              type="datetime-local"
              value={form.publishAt}
              onChange={set('publishAt')}
            />
          </label>
        </div>
        {form.publishAt && (
          <span className="field-hint">
            Scheduled videos upload as private and go public at that time.
          </span>
        )}
      </form>
    </Modal>
  );
}
