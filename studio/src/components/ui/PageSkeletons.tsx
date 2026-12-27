/**
 * Loading placeholders shaped like the real pages, so a page keeps its layout while it loads: the
 * page header, the Library toolbar card, table panels with poster rows, and stacked style cards.
 * Built from the Skeleton block; sizes come from CSS classes (no inline styles).
 */
import {Skeleton} from './Skeleton';

/** The page title, subtitle and (optionally) a header button. */
export function SkeletonPageHeader({action = false}: {action?: boolean}) {
  return (
    <div className="page-header" aria-hidden="true">
      <div className="skeleton-head">
        <span className="skeleton skeleton-page-title" />
        <Skeleton shape="text" size="lg" />
      </div>
      {action && <span className="skeleton skeleton-button skeleton-action" />}
    </div>
  );
}

/** The Library's toolbar card: bucket and status tabs over the filter row. */
export function SkeletonToolbar() {
  return (
    <div className="library-toolbar skeleton-toolbar" aria-hidden="true">
      <div className="skeleton-tabs">
        {Array.from({length: 3}, (_, index) => (
          <span key={index} className="skeleton skeleton-tab" />
        ))}
        <span className="skeleton-tabs-end">
          {Array.from({length: 3}, (_, index) => (
            <span key={index} className="skeleton skeleton-tab" />
          ))}
        </span>
      </div>
      <div className="skeleton-filters">
        <span className="skeleton skeleton-field skeleton-search" />
        {Array.from({length: 3}, (_, index) => (
          <span key={index} className="skeleton skeleton-field skeleton-select" />
        ))}
      </div>
    </div>
  );
}

/** Table-like rows: a poster (tall, wide or none), two lines, a status chip and actions. */
export function SkeletonRows({
  rows = 6,
  thumb = 'tall',
}: {
  rows?: number;
  thumb?: 'tall' | 'wide' | 'none';
}) {
  return (
    <div className="skeleton-rows" aria-hidden="true">
      {Array.from({length: rows}, (_, index) => (
        <div key={index} className="skeleton-row">
          {thumb !== 'none' && <span className={`skeleton skeleton-thumb-${thumb}`} />}
          <div className="skeleton-lines">
            <Skeleton shape="text" size="md" />
            <Skeleton shape="text" size="sm" />
          </div>
          <span className="skeleton skeleton-chip hide-mobile" />
          <span className="skeleton skeleton-icon" />
        </div>
      ))}
    </div>
  );
}

/** A panel with a header (title and line) and skeleton rows. */
export function SkeletonPanel(props: {rows?: number; thumb?: 'tall' | 'wide' | 'none'}) {
  return (
    <section className="panel" aria-hidden="true">
      <header className="panel-header">
        <div className="skeleton-lines skeleton-panel-head">
          <Skeleton shape="text" size="sm" />
          <Skeleton shape="text" size="md" />
        </div>
      </header>
      <SkeletonRows {...props} />
    </section>
  );
}

/** Content style cards, stacked one per row. */
export function SkeletonStyleCards({count = 3}: {count?: number}) {
  return (
    <div className="style-grid" aria-hidden="true">
      {Array.from({length: count}, (_, index) => (
        <div key={index} className="panel style-card">
          <div className="style-card-head">
            <div className="skeleton-lines skeleton-card-head">
              <span className="skeleton skeleton-card-title" />
              <Skeleton shape="text" size="sm" />
            </div>
            <span className="skeleton skeleton-button skeleton-action" />
          </div>
          <Skeleton shape="text" size="full" />
          <Skeleton shape="text" size="lg" />
        </div>
      ))}
    </div>
  );
}
