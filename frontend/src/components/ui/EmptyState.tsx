import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import './EmptyState.css';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  tone?: 'default' | 'error';
}

export function EmptyState({ title, description, icon: Icon = Inbox, action, tone = 'default' }: EmptyStateProps) {
  return (
    <div className={`empty-state empty-state--${tone}`}>
      <span className="empty-state__icon" aria-hidden>
        <Icon size={26} />
      </span>
      <h3 className="empty-state__title">{title}</h3>
      {description && <p className="empty-state__description">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
