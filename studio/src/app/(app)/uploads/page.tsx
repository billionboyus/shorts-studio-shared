/**
 * /uploads: what is scheduled on the connected YouTube channels, and the history of what went out
 * (uploaded from Studio or a review batch, or marked as posted by hand, which the schedule
 * doesn't show once it's live or for channels Studio isn't connected to). ?channel=<id> narrows
 * both lists to one connected channel. A scheduled video Studio uploaded can be deleted from YouTube
 * in either list.
 */
import {PageHeader} from '@/components/ui/PageHeader';
import {Panel} from '@/components/ui/Panel';
import {ChannelFilter} from '@/components/uploads/ChannelFilter';
import {UploadRecordsTable} from '@/components/uploads/UploadRecordsTable';
import {UpcomingList} from '@/components/videos/UpcomingList';
import {requirePageUser} from '@/lib/auth-guard';
import {uploadRecords} from '@/services/library.service';
import {upcomingUploads, uploadChannels} from '@/services/uploads.service';

export default async function UploadsPage({
  searchParams,
}: {
  searchParams: Promise<{channel?: string}>;
}) {
  await requirePageUser();
  const [{channel}, upcoming, records, channels] = await Promise.all([
    searchParams,
    upcomingUploads(Infinity),
    uploadRecords(),
    uploadChannels(),
  ]);
  // An unknown or disconnected channel id shows everything rather than an empty page.
  const selected = channels.some(item => item.id === channel) ? channel! : null;
  const scheduled = selected
    ? upcoming.uploads.filter(item => item.channelId === selected)
    : upcoming.uploads;
  const posted = selected ? records.filter(item => item.channelId === selected) : records;
  const counts = channels.map(item => ({
    ...item,
    count:
      upcoming.uploads.filter(upload => upload.channelId === item.id).length +
      records.filter(record => record.channelId === item.id).length,
  }));
  // The Library video behind each scheduled upload Studio made, by YouTube id: those can be deleted.
  const libraryIds = Object.fromEntries(
    records.flatMap(({video}) =>
      video.posting.status === 'uploaded' && video.posting.scheduled
        ? [[video.posting.videoId, video.id]]
        : [],
    ),
  );
  const name = channels.find(item => item.id === selected)?.name;
  return (
    <>
      <PageHeader
        title="Uploads"
        description="YouTube publishing schedule and Studio upload history."
      />
      {channels.length > 0 && (
        <div className="filter-bar">
          <ChannelFilter
            channels={counts}
            selected={selected}
            total={upcoming.uploads.length + records.length}
          />
        </div>
      )}
      <div className="stack">
        <Panel
          title="Scheduled on YouTube"
          description={name ? `Confirmed on ${name}.` : 'Confirmed on your connected channels.'}
          flush
        >
          <UpcomingList
            uploads={scheduled.slice(0, 12)}
            total={scheduled.length}
            libraryIds={libraryIds}
          />
        </Panel>
        <Panel
          title="Posted from Studio"
          description={
            name
              ? `Went out on ${name}: uploaded from Studio or a review batch, or marked as posted.`
              : 'Uploaded from Studio or a review batch, or marked as posted by hand.'
          }
          flush
        >
          <UploadRecordsTable records={posted} />
        </Panel>
      </div>
    </>
  );
}
