/** What a list or page shows when it has nothing yet: an icon, a title, a line and an action. */
import type {LucideIcon} from 'lucide-react';

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  large = false,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: React.ReactNode;
  large?: boolean;
}) {
  return (
    <div className={`empty${large ? ' empty-large' : ''}`}>
      <span className="empty-icon">
        <Icon size={18} aria-hidden="true" />
      </span>
      <p className="empty-title">{title}</p>
      {text && <p className="empty-text">{text}</p>}
      {action}
    </div>
  );
}
