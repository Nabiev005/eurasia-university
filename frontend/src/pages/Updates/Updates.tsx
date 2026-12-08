import { Newspaper } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { EventCard, PublicNewsCardView } from '../../components/public/PublicCards';
import { EmptyState, SkeletonCards } from '../../components/ui';
import { getErrorMessage, publicApi } from '../../services/api';
import type { NewsCategory, PublicNewsCard } from '../../services/types';
import './Updates.css';

const CATEGORIES: NewsCategory[] = ['events', 'academic', 'general', 'science', 'sport'];

/** Ачык барак: бардык жарыяланган жаңылыктар жана иш-чаралар. */
export default function UpdatesPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const raw = params.get('category');
  const category = CATEGORIES.includes(raw as NewsCategory) ? (raw as NewsCategory) : '';

  const [items, setItems] = useState<PublicNewsCard[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (nextPage: number, replace: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await publicApi.news({ page: nextPage, category: category || undefined });
      setItems((prev) => (replace ? res.items : [...prev, ...res.items]));
      setTotal(res.total);
      setPage(nextPage);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
    void load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const selectCategory = (c: NewsCategory | '') => setParams(c ? { category: c } : {}, { replace: true });

  return (
    <div className="updates">
      <section className="updates__hero">
        <div className="public-container anim-stagger">
          <h1>{t('landing.updatesTitle')}</h1>
          <p>{t('landing.updatesSubtitle')}</p>
        </div>
      </section>

      <div className="public-container updates__body">
        <div className="chips">
          <button className={`chip ${!category ? 'chip--active' : ''}`} onClick={() => selectCategory('')}>
            {t('common.all')}
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} className={`chip ${category === c ? 'chip--active' : ''}`} onClick={() => selectCategory(c)}>
              {t(`news.categories.${c}`)}
            </button>
          ))}
        </div>

        {loading && !items.length ? (
          <SkeletonCards count={6} height={300} />
        ) : error && !items.length ? (
          <div className="card">
            <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
          </div>
        ) : !items.length ? (
          <div className="card">
            <EmptyState icon={Newspaper} title={t('landing.newsEmpty')} />
          </div>
        ) : category === 'events' ? (
          <div className="updates__events reveal-group">
            {items.map((n) => (
              <EventCard key={n.id} item={n} />
            ))}
          </div>
        ) : (
          <div className="updates__grid reveal-group">
            {items.map((n) => (
              <PublicNewsCardView key={n.id} item={n} />
            ))}
          </div>
        )}

        {items.length < total && (
          <button className="btn btn--secondary updates__more" onClick={() => void load(page + 1, false)} disabled={loading}>
            {loading ? t('common.loading') : t('news.loadMore')}
          </button>
        )}
      </div>
    </div>
  );
}
