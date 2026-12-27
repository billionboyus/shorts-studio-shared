/**
 * Finding the connected channel a plan entry or a command names: its YouTube channel id, @handle,
 * nickname or title, case ignored. Shared by the Library's upload window and `pnpm upload`.
 */
type NamedChannel = {youtubeChannelId: string; handle: string; name: string; title: string};

/** The channel `named` refers to, or undefined (also for an empty name). */
export function channelNamed<T extends NamedChannel>(channels: T[], named: string): T | undefined {
  const key = named.trim().toLowerCase().replace(/^@/, '');
  if (!key) return undefined;
  return channels.find(channel =>
    [channel.youtubeChannelId, channel.handle.replace(/^@/, ''), channel.name, channel.title].some(
      value => value && value.toLowerCase() === key,
    ),
  );
}
