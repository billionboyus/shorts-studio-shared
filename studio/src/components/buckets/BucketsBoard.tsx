'use client';
/**
 * The Buckets page: a card per bucket (up to three posters of its newest finals, its channel, how many videos
 * and how many are out), then Unsorted. A card opens the bucket's videos. "New bucket" adds one,
 * optionally tied to a connected channel. A bucket is a label: no file moves.
 */
import {useState} from 'react';
import {Boxes, Clapperboard, Plus} from 'lucide-react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ChannelAvatar} from '@/components/channels/ChannelAvatar';
import {ChannelPicker} from '@/components/channels/ChannelPicker';
import {createBucket, posterUrl} from '@/components/library/library-api';
import {EmptyState} from '@/components/ui/EmptyState';
import {PageHeader} from '@/components/ui/PageHeader';
import {useAction} from '@/hooks/useAction';
import {formatBytes} from '@/lib/format';
import {paths} from '@/lib/paths';
import type {BucketCardSummary} from '@/types';

function BucketCard({card}: {card: BucketCardSummary}) {
  const unsorted = card.id === 'unsorted';
  return (
    <Link
      href={paths.bucket(card.id)}
      className={`panel bucket-card${unsorted ? ' bucket-card-unsorted' : ''}`}
    >
      <span className="bucket-card-posters" aria-hidden="true">
        {card.posterIds.length ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local poster from the API */}
            <img className="bucket-card-backdrop" src={posterUrl(card.posterIds[0])} alt="" />
            {card.posterIds.map(id => (
              // eslint-disable-next-line @next/next/no-img-element -- a local poster from the API
              <img
                key={id}
                className="bucket-card-poster"
                src={posterUrl(id)}
                alt=""
                loading="lazy"
              />
            ))}
          </>
        ) : (
          <span className="bucket-card-empty">
            <Clapperboard size={22} aria-hidden="true" />
            No videos yet
          </span>
        )}
      </span>
      <span className="bucket-card-body">
        <span className="bucket-card-name truncate">{card.name}</span>
        <span className="bucket-card-channel small muted">
          {card.channel ? (
            <>
              <ChannelAvatar name={card.channel.name} picture={card.channel.picture} size={18} />
              <span className="truncate">{card.channel.name}</span>
            </>
          ) : unsorted ? (
            'Finals in no bucket'
          ) : (
            'No channel'
          )}
        </span>
        <span className="bucket-card-stats small">
          <span>
            <strong>{card.videos}</strong> {card.videos === 1 ? 'video' : 'videos'}
          </span>
          <span className="muted">{card.notPosted} not posted</span>
          <span className="muted">{card.posted} posted</span>
          <span className="muted">{formatBytes(card.bytes)}</span>
        </span>
      </span>
    </Link>
  );
}

export function BucketsBoard({
  cards,
  channels,
}: {
  cards: BucketCardSummary[];
  channels: {id: string; name: string; picture: string}[];
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [channelId, setChannelId] = useState('');
  const add = useAction();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!(await add.run(() => createBucket(name.trim(), channelId || null)))) return;
    setName('');
    setChannelId('');
    setAdding(false);
    router.refresh();
  };

  const buckets = cards.filter(card => card.id !== 'unsorted');
  return (
    <>
      <PageHeader
        title="Buckets"
        description="Groups of finals, one per channel or made by hand. Open one to see its videos."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(!adding)}>
            <Plus size={15} aria-hidden="true" />
            New bucket
          </button>
        }
      />
      <div className="stack">
        {adding && (
          <form
            className="panel inline-form bucket-new-form"
            onSubmit={event => void submit(event)}
          >
            <input
              className="input"
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="Bucket name"
              aria-label="Bucket name"
              maxLength={60}
              required
              autoFocus
            />
            <ChannelPicker
              label="Channel"
              channels={channels}
              value={channelId}
              onChange={setChannelId}
              emptyLabel="No channel"
            />
            <button type="submit" className="btn btn-primary" disabled={add.busy || !name.trim()}>
              {add.busy ? 'Adding…' : 'Add bucket'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>
              Cancel
            </button>
            {add.error && (
              <p className="form-error" role="alert">
                {add.error}
              </p>
            )}
          </form>
        )}
        {buckets.length === 0 && (
          <div className="panel">
            <EmptyState
              icon={Boxes}
              title="No buckets yet"
              text="Uploading a final files it in a bucket named after its channel, or make one here."
            />
          </div>
        )}
        <div className="bucket-grid">
          {cards.map(card => (
            <BucketCard key={card.id} card={card} />
          ))}
        </div>
      </div>
    </>
  );
}
