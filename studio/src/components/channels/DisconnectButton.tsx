'use client';
/** Removes a channel from Studio (after confirming) and returns to the channel list. */
import {useRouter} from 'next/navigation';
import {ConfirmButton} from '@/components/ui/ConfirmButton';
import {apiRequest} from '@/lib/api-client';
import {paths} from '@/lib/paths';

export function DisconnectButton({channelId}: {channelId: string}) {
  const router = useRouter();
  return (
    <ConfirmButton
      className="btn btn-danger-outline"
      label="Remove from Studio"
      question="Remove this channel and its planned videos?"
      confirmLabel="Remove"
      action={() => apiRequest(`channels/${channelId}/disconnect`, {body: {}})}
      onDone={() => {
        router.replace(paths.channels);
        router.refresh();
      }}
    />
  );
}
