/**
 * A grey placeholder block with a soft shimmer, shown where content is still loading. Sizes come
 * from CSS classes (the CSP blocks inline styles): pick the shape and size closest to the content.
 */
export function Skeleton({
  shape = 'text',
  size = 'md',
}: {
  shape?: 'text' | 'title' | 'circle' | 'field' | 'panel' | 'button' | 'stat';
  size?: 'sm' | 'md' | 'lg' | 'full';
}) {
  return <span className={`skeleton skeleton-${shape} skeleton-w-${size}`} aria-hidden="true" />;
}
