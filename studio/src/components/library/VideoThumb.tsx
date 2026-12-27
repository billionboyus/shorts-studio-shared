/**
 * A video's poster in a list row, in the video's own shape like the classic Studio: a vertical
 * video as a narrow 9:16 frame, a horizontal one as a 16:9 frame. The length sits on the poster
 * (top corner of a vertical one, bottom corner of a horizontal one). Both sit centred in the same
 * slot so titles line up.
 */
import {formatDuration} from '@/lib/format';
import type {LibraryVideoSummary} from '@/types';
import {posterUrl} from './library-api';

/** Taller than wide; a video ffprobe couldn't read counts as vertical when it's a Short. */
export const isVertical = (video: LibraryVideoSummary) =>
  video.width && video.height ? video.height > video.width : video.format === 'short';

export function VideoThumb({video}: {video: LibraryVideoSummary}) {
  const vertical = isVertical(video);
  return (
    <span className="thumb-slot">
      <span className={`media-thumb ${vertical ? 'media-thumb-tall' : 'media-thumb-wide'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a local poster from the API */}
        <img src={posterUrl(video.id)} alt="" loading="lazy" />
        {video.duration !== null && (
          <span className="thumb-duration">{formatDuration(video.duration)}</span>
        )}
      </span>
    </span>
  );
}
