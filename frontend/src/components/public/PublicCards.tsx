import { CalendarDays, Clock, FlaskConical, GraduationCap, MapPin, Newspaper, Trophy, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatDate } from '../../i18n';
import type { NewsCategory, PublicNewsCard } from '../../services/types';
import './PublicCards.css';

export const CATEGORY_ICON: Record<NewsCategory, LucideIcon> = {
  general: Newspaper,
  academic: GraduationCap,
  events: CalendarDays,
  sport: Trophy,
  science: FlaskConical,
};

/** Сүрөт жок болсо — категориянын түсү жана сүрөтчөсү. */
export function NewsCover({ item, className = '' }: { item: PublicNewsCard; className?: string }) {
  const Icon = CATEGORY_ICON[item.category] ?? Newspaper;
  return (
    <div
      className={`news-cover news-cover--${item.category} ${className}`}
      style={item.imageUrl ? { backgroundImage: `url(${item.imageUrl})` } : undefined}
    >
      {!item.imageUrl && <Icon size={40} strokeWidth={1.5} />}
    </div>
  );
}

export function PublicNewsCardView({ item }: { item: PublicNewsCard }) {
  const { t } = useTranslation();
  return (
    <Link to={`/updates/${item.id}`} className="pub-news-card">
      <NewsCover item={item} className="pub-news-card__cover" />
      <div className="pub-news-card__body">
        <div className="pub-news-card__meta">
          <span className="pub-tag">{t(`news.categories.${item.category}`)}</span>
          <span>{formatDate(item.createdAt)}</span>
        </div>
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        <span className="pub-link">{t('news.readMore')} →</span>
      </div>
    </Link>
  );
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function EventCard({ item }: { item: PublicNewsCard }) {
  const { t } = useTranslation();
  const date = item.eventDate ?? item.createdAt;
  const isPast = new Date(date).getTime() < Date.now();
  return (
    <Link to={`/updates/${item.id}`} className={`event-card ${isPast ? 'event-card--past' : ''}`}>
      <div className="event-card__date" aria-hidden>
        <span className="event-card__day">{formatDate(date, { day: 'numeric' })}</span>
        <span className="event-card__month">{formatDate(date, { month: 'short' })}</span>
      </div>
      <div className="event-card__body">
        <h3>{item.title}</h3>
        <p>{item.summary}</p>
        <div className="event-card__info">
          {item.eventDate && (
            <span>
              <Clock size={14} /> {formatDate(item.eventDate, { weekday: 'long' })}, {formatTime(item.eventDate)}
            </span>
          )}
          {item.location && (
            <span>
              <MapPin size={14} /> {item.location}
            </span>
          )}
          {isPast && <span className="pub-tag pub-tag--muted">{t('landing.past')}</span>}
        </div>
      </div>
    </Link>
  );
}
