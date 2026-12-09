import { CalendarClock, CalendarDays, MapPin, Newspaper, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, Gallery, GalleryUpload, ImageUpload, Modal, RichText, SkeletonCards, TextFormatBar } from '../../components/ui';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { getErrorMessage, newsApi } from '../../services/api';
import type { News, NewsCategory } from '../../services/types';
import './News.css';

const CATEGORIES: NewsCategory[] = ['general', 'academic', 'events', 'sport', 'science'];
const emptyForm = {
  title: '',
  summary: '',
  content: '',
  category: 'general' as NewsCategory,
  imageUrl: '',
  images: [] as string[],
  eventDate: '',
  location: '',
  published: true,
  pinned: false,
  publishAt: '',
};

const isScheduled = (n: Pick<News, 'publishAt'>) => Boolean(n.publishAt && new Date(n.publishAt) > new Date());

/** ISO → datetime-local талаасы үчүн жергиликтүү убакыт (YYYY-MM-DDTHH:mm). */
function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const contentRef = useRef<HTMLTextAreaElement>(null);

  // Билдирүүдөн келгенде (/news?open=<id>) жаңылыкты дароо ачат
  const openId = searchParams.get('open');
  useEffect(() => {
    if (!openId) return;
    newsApi
      .get(openId)
      .then(setOpened)
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        searchParams.delete('open');
        setSearchParams(searchParams, { replace: true });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);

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

  /* ---------- Жаңылык кошуу / түзөтүү ---------- */
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: News) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      summary: item.summary,
      content: item.content,
      category: item.category,
      imageUrl: item.imageUrl ?? '',
      images: item.images ?? [],
      eventDate: toLocalInput(item.eventDate),
      location: item.location ?? '',
      published: item.published,
      pinned: item.pinned,
      publishAt: isScheduled(item) ? toLocalInput(item.publishAt) : '',
    });
    setOpened(null);
    setModalOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEvent = form.category === 'events';
      const body = {
        ...form,
        imageUrl: form.imageUrl || null,
        // datetime-local → ISO (браузердин убакыт алкагы менен)
        eventDate: isEvent && form.eventDate ? new Date(form.eventDate).toISOString() : null,
        location: isEvent ? form.location || null : null,
        publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : null,
      };
      if (editingId) {
        const updated = await newsApi.update(editingId, body);
        setItems((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      } else {
        await newsApi.create(body);
        void load(1, true);
      }
      toast.success(t('common.saved'));
      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);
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
          <button className="btn btn--primary" onClick={openCreate}>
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
                  <h3>
                    {n.pinned && <Pin size={15} className="news__pin" aria-label={t('news.pinned')} />} {n.title}
                  </h3>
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
              <>
                <button className="btn btn--danger" onClick={() => void remove(opened.id)}>
                  <Trash2 size={16} /> {t('common.delete')}
                </button>
                <button className="btn btn--primary" onClick={() => openEdit(opened)}>
                  <Pencil size={16} /> {t('common.edit')}
                </button>
              </>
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
            <RichText text={opened.content} />
            {opened.images?.length > 0 && <Gallery images={opened.images} />}
          </article>
        </Modal>
      )}

      <Modal
        open={modalOpen}
        size="lg"
        title={editingId ? t('news.editNews') : t('news.addNews')}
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
          </div>
          <div className="field">
            <span className="field__label">{t('news.image')}</span>
            <ImageUpload value={form.imageUrl} onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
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
          <div className="field">
            <span className="field__label">{t('news.content')}</span>
            <TextFormatBar target={contentRef} value={form.content} onChange={(content) => setForm((f) => ({ ...f, content }))} />
            <textarea
              ref={contentRef}
              className="textarea news__content-input"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              required
              minLength={3}
            />
            <span className="field__hint">{t('news.formatHint')}</span>
          </div>
          <div className="field">
            <span className="field__label">{t('news.gallery')}</span>
            <GalleryUpload value={form.images} onChange={(images) => setForm((f) => ({ ...f, images }))} />
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field__label">{t('news.publishAt')}</span>
              <input
                className="input"
                type="datetime-local"
                value={form.publishAt}
                min={toLocalInput(new Date().toISOString())}
                onChange={(e) => setForm({ ...form, publishAt: e.target.value })}
              />
              <span className="field__hint">{t('news.publishAtHint')}</span>
            </label>
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            {t('news.publishNow')}
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
            {t('news.pinToTop')}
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
      {item.pinned && (
        <Badge tone="primary">
          <Pin size={11} /> {t('news.pinned')}
        </Badge>
      )}
      {!item.published && <Badge tone="warning">{t('news.draft')}</Badge>}
      {item.published && isScheduled(item) && (
        <Badge tone="warning">
          <CalendarClock size={11} /> {t('news.scheduled', { date: formatDate(item.publishAt!, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}
        </Badge>
      )}
      <span>
        <CalendarDays size={13} /> {formatDate(item.createdAt)}
      </span>
    </span>
  );
}
