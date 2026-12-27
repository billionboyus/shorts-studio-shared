/** POST /api/channels/[id]: the signed-in owner. Changes the channel's nickname, posting rhythm, content style, notes and template settings. */
import {withRoute} from '@/lib/route';
import {saveChannelSettings} from '@/services/channel-manifest.service';

export const POST = withRoute({access: 'user', json: true}, ({params, body}) =>
  saveChannelSettings(params.id, {
    nickname: body.nickname,
    videosPerDay: body.videosPerDay,
    contentStyle: body.contentStyle,
    notes: body.notes,
    template: body.template,
  }),
);
