'use client';
/**
 * A channel's settings: its nickname, how often it should get a video, the content style its Shorts
 * are made in and the owner's notes for them (the shorts skill reads both from
 * channel-shorts/channels.json).
 */
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {useAction} from '@/hooks/useAction';
import {apiRequest} from '@/lib/api-client';
import {REACTION_LOOKS} from '@/lib/reaction-looks';
import type {ChannelSummary, StyleName} from '@/types';

/** An optional px field: null when empty (use the style's value). */
const pixels = (value: FormDataEntryValue | null) =>
  typeof value === 'string' && value.trim() ? Number(value) : null;

/** Changes whenever a saved setting does. */
const savedKey = (channel: ChannelSummary) =>
  JSON.stringify([
    channel.nickname,
    channel.videosPerDay,
    channel.contentStyle,
    channel.notes,
    channel.template,
  ]);

export function ChannelSettingsForm({
  channel,
  styles,
  fonts,
}: {
  channel: ChannelSummary;
  styles: StyleName[];
  fonts: string[];
}) {
  const router = useRouter();
  const {run, busy, error} = useAction();
  const [saved, setSaved] = useState(false);

  const submit = async (form: FormData) => {
    setSaved(false);
    const ok = await run(() =>
      apiRequest(`channels/${channel.id}`, {
        body: {
          nickname: form.get('nickname'),
          videosPerDay: Number(form.get('videosPerDay')),
          contentStyle: form.get('contentStyle') ?? '',
          notes: form.get('notes') ?? '',
          template: {
            highlightColor: form.get('highlightColor') ?? '',
            captionFace: form.get('captionFace') ?? '',
            captionSize: pixels(form.get('captionSize')),
            captionLineHeight: pixels(form.get('captionLineHeight')),
            clipTop: pixels(form.get('clipTop')),
            captionGap: pixels(form.get('captionGap')),
            commentLook: form.get('commentLook') ?? '',
          },
        },
      }),
    );
    if (!ok) return;
    setSaved(true);
    router.refresh();
  };

  return (
    // React resets a form after its action runs; keyed on the saved values, it remounts with them
    // once the page refreshes, instead of showing what was there before the save.
    <form className="stack" action={submit} key={savedKey(channel)}>
      <label className="field">
        <span className="field-label">Nickname</span>
        <input
          className="input"
          name="nickname"
          defaultValue={channel.nickname}
          placeholder={channel.title || 'YouTube title'}
          maxLength={60}
        />
      </label>
      <label className="field">
        <span className="field-label">Posts</span>
        <span className="input-suffix">
          <input
            className="input"
            name="videosPerDay"
            type="number"
            min={1}
            max={24}
            required
            defaultValue={channel.videosPerDay}
          />
          <span className="muted">videos a day</span>
        </span>
      </label>
      <label className="field">
        <span className="field-label">Content style</span>
        <select className="select" name="contentStyle" defaultValue={channel.contentStyle}>
          <option value="">No style yet</option>
          {styles.map(style => (
            <option key={style.id} value={style.id}>
              {style.name}
            </option>
          ))}
          {channel.contentStyle && !styles.some(style => style.id === channel.contentStyle) && (
            <option value={channel.contentStyle}>
              {channel.contentStyle} (not in styles.json)
            </option>
          )}
        </select>
        <span className="field-hint">
          New Shorts for this channel are made in this style when you ask Claude to source content
          for it.
        </span>
      </label>
      <fieldset className="field-group">
        <legend className="field-label">Template for this channel</legend>
        <span className="field-hint">
          Saved for this channel only, over its content style. Leave a field empty to keep the
          style&rsquo;s own.
        </span>
        <div className="form-row">
          <label className="field field-grow">
            <span className="field-label">Highlight colour</span>
            <input
              className="input"
              name="highlightColor"
              defaultValue={channel.template.highlightColor}
              placeholder="#FF3EA5"
              pattern="#[0-9A-Fa-f]{6}"
              maxLength={7}
            />
          </label>
          <label className="field field-grow">
            <span className="field-label">Headline font</span>
            <select
              className="select"
              name="captionFace"
              defaultValue={channel.template.captionFace}
            >
              <option value="">Style&rsquo;s font</option>
              {fonts.map(font => (
                <option key={font} value={font}>
                  {font.replace(/\.ttf$/, '')}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label className="field field-grow">
            <span className="field-label">Headline size</span>
            <input
              className="input"
              name="captionSize"
              type="number"
              min={30}
              max={80}
              defaultValue={channel.template.captionSize ?? ''}
            />
          </label>
          <label className="field field-grow">
            <span className="field-label">Headline line height</span>
            <span className="input-suffix">
              <input
                className="input"
                name="captionLineHeight"
                type="number"
                min={40}
                max={120}
                defaultValue={channel.template.captionLineHeight ?? ''}
              />
              <span className="muted">px</span>
            </span>
          </label>
        </div>
        <div className="form-row">
          <label className="field field-grow">
            <span className="field-label">Clip starts at</span>
            <span className="input-suffix">
              <input
                className="input"
                name="clipTop"
                type="number"
                min={0}
                max={1400}
                defaultValue={channel.template.clipTop ?? ''}
              />
              <span className="muted">px</span>
            </span>
          </label>
          <label className="field field-grow">
            <span className="field-label">Gap above the clip</span>
            <span className="input-suffix">
              <input
                className="input"
                name="captionGap"
                type="number"
                min={0}
                max={300}
                defaultValue={channel.template.captionGap ?? ''}
              />
              <span className="muted">px</span>
            </span>
          </label>
        </div>
        <label className="field">
          <span className="field-label">Reaction line</span>
          <select className="select" name="commentLook" defaultValue={channel.template.commentLook}>
            <option value="">Style&rsquo;s look</option>
            {REACTION_LOOKS.map(look => (
              <option key={look.id} value={look.id}>
                {look.name}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      <label className="field">
        <span className="field-label">Notes for this channel</span>
        <textarea
          className="input textarea-tall"
          name="notes"
          defaultValue={channel.notes}
          maxLength={4000}
          placeholder="Where this channel's content comes from, and how its headlines are worded"
        />
        <span className="field-hint">
          Standing instructions any agent follows when making Shorts for this channel, on top of the
          content style.
        </span>
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="form-success" role="status">
          Saved.
        </p>
      )}
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
