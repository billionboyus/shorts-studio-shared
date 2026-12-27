/**
 * The app's URLs, built in one place. Change a route here and every link follows.
 */
export const paths = {
  home: '/',
  signIn: '/sign-in',
  overview: '/overview',
  channels: '/channels',
  channel: (id: string) => `/channels/${id}`,
  channelSettings: (id: string) => `/channels/${id}/settings`,
  channelAnalytics: (id: string, range?: number) =>
    `/channels/${id}/analytics${range ? `?range=${range}` : ''}`,
  library: '/library',
  buckets: '/buckets',
  /** A bucket's videos; 'unsorted' for the finals in no bucket. */
  bucket: (id: string) => `/buckets/${id}`,
  previews: '/previews',
  uploads: '/uploads',
  uploadsFor: (channelId: string) => `/uploads?channel=${encodeURIComponent(channelId)}`,
  contentStyles: '/content-styles',
  settings: '/settings',
} as const;
