import { ArrowLeft, CalendarDays, Clock, MapPin, UserRound } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatTime, NewsCover } from '../../components/public/PublicCards';
import { EmptyState, Skeleton } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { formatDate } from '../../i18n';
import { publicApi } from '../../services/api';
import './Article.css';

/** Ачык барак: бир жаңылыктын же иш-чаранын толук тексти. */
export default function ArticlePage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: item, loading, error } = useApi(() => publicApi.article(id), [id]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);

  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/updates'));

  return (
    <div className="public-container article">
      <button type="button" className="btn btn--ghost article__back" onClick={goBack}>
        <ArrowLeft size={18} /> {t('landing.back')}
      </button>

      {loading ? (
        <div className="article__skeleton">
          <Skeleton height={36} width="70%" />
          <Skeleton height={18} width="40%" />
          <Skeleton height={320} />
        </div>
      ) : error || !item ? (
        <div className="card">
          <EmptyState
            title={t('landing.notFound')}
            description={error ?? undefined}
            action={
              <Link to="/" className="btn btn--primary">
                {t('landing.backHome')}
              </Link>
            }
          />
        </div>
      ) : (
        <article className="anim-fade-up">
          <header className="article__header">
            <span className="pub-tag">{t(`news.categories.${item.category}`)}</span>
            <h1>{item.title}</h1>
            <div className="article__meta">
              <span>
                <CalendarDays size={15} /> {t('landing.published')}: {formatDate(item.createdAt)}
              </span>
              {item.author && (
                <span>
                  <UserRound size={15} /> {item.author.lastName} {item.author.firstName}
                </span>
              )}
            </div>
          </header>

          {(item.eventDate || item.location) && (
            <div className="article__event">
              {item.eventDate && (
                <div>
                  <CalendarDays size={20} />
                  <span>
                    <small>{t('news.eventDate')}</small>
                    <strong>
                      {formatDate(item.eventDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </strong>
                  </span>
                </div>
              )}
              {item.eventDate && (
                <div>
                  <Clock size={20} />
                  <span>
                    <small>{t('landing.time')}</small>
                    <strong>{formatTime(item.eventDate)}</strong>
                  </span>
                </div>
              )}
              {item.location && (
                <div>
                  <MapPin size={20} />
                  <span>
                    <small>{t('news.location')}</small>
                    <strong>{item.location}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          <NewsCover item={item} className="article__cover" />

          <div className="article__content">
            <p className="article__lead">{item.summary}</p>
            {item.content
              .split('\n')
              .filter((p) => p.trim())
              .map((para, i) => (
                <p key={i}>{para}</p>
              ))}
          </div>
        </article>
      )}
    </div>
  );
}
