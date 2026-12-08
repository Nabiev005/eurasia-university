import type { LucideIcon } from 'lucide-react';
import './KpiCard.css';

interface KpiCardProps {
  label: string;
  value: string | number;
  suffix?: string;
  icon?: LucideIcon;
  hint?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
}

export function KpiCard({ label, value, suffix, icon: Icon, hint, tone = 'primary' }: KpiCardProps) {
  return (
    <article className={`kpi-card kpi-card--${tone}`}>
      <div className="kpi-card__top">
        <span className="kpi-card__label">{label}</span>
        {Icon && (
          <span className="kpi-card__icon" aria-hidden>
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="kpi-card__value">
        {value}
        {suffix && <span className="kpi-card__suffix">{suffix}</span>}
      </div>
      {hint && <p className="kpi-card__hint">{hint}</p>}
    </article>
  );
}
