import { CalendarDays, MapPin, Newspaper, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, Modal, SkeletonCards } from '../../components/ui';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { getErrorMessage, newsApi } from '../../services/api';
import type { News, NewsCategory } from '../../services/types';
import './News.css';

const CATEGORIES: NewsCategory[] = ['general', 'academic', 'events', 'sport', 'science'];
const emptyForm = { title: '', summary: '', content: '', category: 'general' as NewsCategory, imageUrl: '', eventDate: '', location: '', published: true };

export default function NewsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can('news:manage');

  const [category, setCategory] = useState<NewsCategory | ''>('');
  const [items, setItems] = useState<News[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState<News | null>(null);

  const load = async (nextPage: number, replace: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await newsApi.list({ page: nextPage, category: category || undefined });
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
    void load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  /* ---------- Жаңылык кошуу ---------- */
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEvent = form.category === 'events';
      await newsApi.create({
        ...form,
        imageUrl: form.imageUrl || null,
        // datetime-local → ISO (браузердин убакыт алкагы менен)
        eventDate: isEvent && form.eventDate ? new Date(form.eventDate).toISOString() : null,
        location: isEvent ? form.location || null : null,
      });
      toast.success(t('common.saved'));
      setModalOpen(false);
      setForm(emptyForm);
      void load(1, true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await newsApi.remove(id);
      toast.success(t('common.deleted'));
      setOpened(null);
      void load(1, true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const [featured, ...rest] = items;

  return (
    <div className="page news">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('news.title')}</h1>
          <p className="page-header__subtitle">{t('news.subtitle')}</p>
        </div>
        {canManage && (
          <button className="btn btn--primary" onClick={() => setModalOpen(true)}>
            <Plus size={18} /> {t('news.addNews')}
          </button>
        )}
      </header>

      <div className="chips">
        <button className={`chip ${!category ? 'chip--active' : ''}`} onClick={() => setCategory('')}>
          {t('common.all')}
        </button>
        {CATEGORIES.map((c) => (
          <button key={c} className={`chip ${category === c ? 'chip--active' : ''}`} onClick={() => setCategory(c)}>
            {t(`news.categories.${c}`)}
          </button>
        ))}
      </div>

      {loading && !items.length ? (
        <SkeletonCards count={3} height={240} />
      ) : error && !items.length ? (
        <div className="card">
          <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
        </div>
      ) : !items.length ? (
        <div className="card">
          <EmptyState icon={Newspaper} title={t('news.empty')} />
        </div>
      ) : (
        <>
          <button type="button" className="news-featured" onClick={() => setOpened(featured)}>
            <div className="news-featured__media" style={featured.imageUrl ? { backgroundImage: `url(${featured.imageUrl})` } : undefined}>
              {!featured.imageUrl && <Newspaper size={48} />}
            </div>
            <div className="news-featured__body">
              <NewsMeta item={featured} />
              <h2>{featured.title}</h2>
              <p>{featured.summary}</p>
              <span className="news__more">{t('news.readMore')} →</span>
            </div>
          </button>

          {rest.length > 0 && (
            <div className="grid-cards">
              {rest.map((n) => (
                <button key={n.id} type="button" className="news-card" onClick={() => setOpened(n)}>
                  <NewsMeta item={n} />
                  <h3>{n.title}</h3>
                  <p>{n.summary}</p>
                  <span className="news__more">{t('news.readMore')} →</span>
                </button>
              ))}
            </div>
          )}

          {items.length < total && (
            <button className="btn btn--secondary news__load-more" onClick={() => void load(page + 1, false)} disabled={loading}>
              {loading ? t('common.loading') : t('news.loadMore')}
            </button>
          )}
        </>
      )}

      {opened && (
        <Modal
          open
          size="lg"
          title={opened.title}
          onClose={() => setOpened(null)}
          footer={
            canManage ? (
              <button className="btn btn--danger" onClick={() => void remove(opened.id)}>
                <Trash2 size={16} /> {t('common.delete')}
              </button>
            ) : undefined
          }
        >
          <article className="news-article">
            <NewsMeta item={opened} />
            {(opened.eventDate || opened.location) && (
              <p className="news-article__event">
                {opened.eventDate && (
                  <span>
                    <CalendarDays size={15} /> {formatDate(opened.eventDate, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
                {opened.location && (
                  <span>
                    <MapPin size={15} /> {opened.location}
                  </span>
                )}
              </p>
            )}
            {opened.imageUrl && <img src={opened.imageUrl} alt="" className="news-article__image" />}
            <p className="news-article__summary">{opened.summary}</p>
            {opened.content.split('\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </article>
        </Modal>
      )}

      <Modal
        open={modalOpen}
        size="lg"
        title={t('news.addNews')}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" type="submit" form="news-form" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="news-form" className="form" onSubmit={submit}>
          <label className="field">
            <span className="field__label">{t('news.newsTitle')}</span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} />
          </label>
          <div className="form-grid">
            <label className="field">
              <span className="field__label">{t('news.category')}</span>
              <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NewsCategory })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(`news.categories.${c}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field__label">{t('news.imageUrl')}</span>
              <input className="input" type="url" placeholder="https://" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
            </label>
          </div>
          {form.category === 'events' && (
            <>
              <div className="form-grid">
                <label className="field">
                  <span className="field__label">{t('news.eventDate')}</span>
                  <input className="input" type="datetime-local" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} required />
                </label>
                <label className="field">
                  <span className="field__label">{t('news.location')}</span>
                  <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} maxLength={200} />
                </label>
              </div>
              <p className="news__event-hint">{t('news.eventHint')}</p>
            </>
          )}
          <label className="field">
            <span className="field__label">{t('news.summary')}</span>
            <textarea className="textarea news__summary-input" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} required minLength={3} maxLength={400} />
          </label>
          <label className="field">
            <span className="field__label">{t('news.content')}</span>
            <textarea className="textarea news__content-input" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required minLength={3} />
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            {t('news.publishNow')}
          </label>
        </form>
      </Modal>
    </div>
  );
}

function NewsMeta({ item }: { item: News }) {
  const { t } = useTranslation();
  return (
    <span className="news__meta">
      <Badge tone="primary">{t(`news.categories.${item.category}`)}</Badge>
      {!item.published && <Badge tone="warning">{t('news.draft')}</Badge>}
      <span>
        <CalendarDays size={13} /> {formatDate(item.createdAt)}
      </span>
    </span>
  );
}
