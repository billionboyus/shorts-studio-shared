/**
 * The title block at the top of each page: the title (with an optional back button beside it), a
 * one-line description, and optional actions on the right.
 */
import {BackButton} from './BackButton';

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  /** A back button left of the title: where it goes and what it is called (for screen readers). */
  back?: {href: string; label: string};
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        {back ? (
          <div className="page-title-row">
            <BackButton {...back} />
            <h1 className="page-title">{title}</h1>
          </div>
        ) : (
          <h1 className="page-title">{title}</h1>
        )}
        {description && <p className="page-subtitle">{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}
