/**
 * One headline number on a page (e.g. "Scheduled 7"), with an icon, label, optional hint, and an
 * optional change against an earlier period: a small up/down pill beside the number, with what it
 * compares against underneath. Each line stays on one line (long text is cut with "…").
 */
import {Minus, TrendingDown, TrendingUp, type LucideIcon} from 'lucide-react';

const changeIcons = {up: TrendingUp, down: TrendingDown, flat: Minus};

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  small = false,
  change,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: 'warning';
  small?: boolean;
  change?: {text: string; direction: 'up' | 'down' | 'flat'; label: string};
}) {
  const ChangeIcon = change ? changeIcons[change.direction] : null;
  return (
    <div className={`stat${tone ? ` stat-${tone}` : ''}`}>
      <p className="stat-label" title={label}>
        <Icon size={14} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </p>
      <div className="stat-value-row">
        <p className={`stat-value${small ? ' stat-value-sm' : ''}`}>{value}</p>
        {change && ChangeIcon && (
          <span className={`change-pill change-${change.direction}`}>
            <ChangeIcon size={12} aria-hidden="true" />
            {change.text}
          </span>
        )}
      </div>
      {change && (
        <p className="stat-hint truncate" title={change.label}>
          {change.label}
        </p>
      )}
      {hint && (
        <p className="stat-hint truncate" title={hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
