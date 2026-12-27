/**
 * /channels/[id]/settings: how Studio names and paces the channel, its content style, what its connection can do, and
 * removing it from Studio (which never touches YouTube or the Google grant).
 */
import {notFound} from 'next/navigation';
import {ChannelHeader} from '@/components/channels/ChannelHeader';
import {ChannelSettingsForm} from '@/components/channels/ChannelSettingsForm';
import {DisconnectButton} from '@/components/channels/DisconnectButton';
import {Panel} from '@/components/ui/Panel';
import {requirePageUser} from '@/lib/auth-guard';
import {errorStatus} from '@/lib/errors';
import {contentStyleNames} from '@/services/content-styles.service';
import {fontNames} from '@/services/media/styles-manifest';
import {channelSummary, snapshot} from '@/services/uploads.service';

/** The channel, or a 404 when it isn't connected. */
async function channelOr404(id: string) {
  try {
    return channelSummary(await snapshot(id));
  } catch (error) {
    if (errorStatus(error) === 404) notFound();
    throw error;
  }
}

export default async function ChannelSettingsPage({params}: {params: Promise<{id: string}>}) {
  await requirePageUser();
  const channel = await channelOr404((await params).id);
  const [styles, fonts] = await Promise.all([contentStyleNames(), fontNames()]);
  return (
    <>
      <ChannelHeader channel={channel} />
      <div className="grid-2">
        <Panel
          title="Settings"
          description="How Studio names and paces this channel, the style its Shorts are made in, and this channel’s own template settings and notes."
        >
          <ChannelSettingsForm channel={channel} styles={styles} fonts={fonts} />
        </Panel>
        <div className="stack">
          <Panel title="Access">
            <p className="small muted">
              {channel.access === 'full'
                ? 'Full access: Studio reads the channel and can upload new videos you start from the Library. It never edits or deletes videos already on YouTube.'
                : 'Read-only: Studio can see the channel’s uploads but can’t upload. Connect the channel again (Channels → Connect channel) to give Studio full access.'}
            </p>
          </Panel>
          <Panel title="Remove channel">
            <div className="stack">
              <p className="small muted">
                Removes the channel and its planned videos from Studio. Nothing changes on YouTube,
                and Moments and your pipelines keep their access.
              </p>
              <div>
                <DisconnectButton channelId={channel.id} />
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
