/**
 * One content style as a compact card: its name, the channel it was learned from, what it looks
 * like, what renders it, how many Library finals use it, its analysis folder (report, frames,
 * cuts, transcripts) when one was saved, the channels whose Shorts use it, and its full write-up
 * (opened in place).
 */
import Link from 'next/link';
import {ChannelAvatar} from '@/components/channels/ChannelAvatar';
import {paths} from '@/lib/paths';
import type {ContentStyleSummary} from '@/types';
import {StyleFolderButton} from './StyleFolderButton';

export function ContentStyleCard({style}: {style: ContentStyleSummary}) {
  return (
    <section className="panel style-card">
      <header className="style-card-head">
        <div className="stack-xs">
          <h2 className="panel-title">{style.name}</h2>
          <p className="small muted">
            {style.kind}
            {style.from && ` · from ${style.from}`}
          </p>
        </div>
        <Link className="badge badge-plain" href={paths.library}>
          {style.finals === 1 ? '1 final' : `${style.finals} finals`}
        </Link>
      </header>
      <p className="style-card-summary">{style.summary}</p>
      <dl className="facts facts-compact">
        <dt>Renders with</dt>
        <dd className="mono truncate">{style.renderedWith}</dd>
        <dt>Analysis</dt>
        <dd className={style.analysisPath ? 'mono truncate' : 'muted'}>
          {style.analysisPath || 'Not saved'}
        </dd>
        <dt>Channels</dt>
        <dd>
          {style.channels.length ? (
            <span className="style-channels">
              {style.channels.map(channel => (
                <Link
                  key={channel.id}
                  className="style-channel"
                  href={paths.channelSettings(channel.id)}
                >
                  <ChannelAvatar name={channel.name} picture={channel.picture} size={18} />
                  <span className="truncate">{channel.name}</span>
                </Link>
              ))}
            </span>
          ) : (
            <span className="muted">None yet</span>
          )}
        </dd>
      </dl>
      <div className="style-card-foot">
        {style.spec ? (
          <details className="spec">
            <summary>Read the write-up</summary>
            <pre className="spec-text">{style.spec}</pre>
          </details>
        ) : (
          <span className="small muted">No write-up</span>
        )}
        {style.analysisPath && <StyleFolderButton styleId={style.id} />}
      </div>
    </section>
  );
}
