import { BookMarked, BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, ImageUpload, Modal, SkeletonCards } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage, libraryApi } from '../../services/api';
import './Library.css';

const emptyBook = { title: '', author: '', year: '', category: '', isbn: '', description: '', fileUrl: '', coverUrl: '', coverColor: '#0284C7' };

export default function LibraryPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can('library:manage');

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(id);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    () => libraryApi.list({ q: debounced || undefined, category: category || undefined }),
    [debounced, category],
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyBook);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await libraryApi.create({ ...form, year: form.year ? Number(form.year) : null });
      toast.success(t('common.saved'));
      setModalOpen(false);
      setForm(emptyBook);
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await libraryApi.remove(id);
      toast.success(t('common.deleted'));
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="page library">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('library.title')}</h1>
          <p className="page-header__subtitle">{t('library.subtitle')}</p>
        </div>
        {canManage && (
          <button className="btn btn--primary" onClick={() => setModalOpen(true)}>
            <Plus size={18} /> {t('library.addBook')}
          </button>
        )}
      </header>

      <div className="library__filters">
        <div className="search-input">
          <Search size={18} />
          <input
            className="input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('library.searchPlaceholder')}
            aria-label={t('common.search')}
          />
        </div>
        <div className="chips">
          <button className={`chip ${!category ? 'chip--active' : ''}`} onClick={() => setCategory('')}>
            {t('library.allCategories')}
          </button>
          {data?.categories.map((c) => (
            <button key={c.name} className={`chip ${category === c.name ? 'chip--active' : ''}`} onClick={() => setCategory(c.name)}>
              {c.name} <span className="library__chip-count">{c.count}</span>
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <SkeletonCards count={8} height={260} />
      ) : error ? (
        <div className="card">
          <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
        </div>
      ) : !data?.items.length ? (
        <div className="card">
          <EmptyState icon={BookMarked} title={t('library.empty')} />
        </div>
      ) : (
        <>
          <p className="muted library__count">{t('library.found', { count: data.items.length })}</p>
          <div className="library__grid">
            {data.items.map((b) => (
              <article key={b.id} className="book">
                <div className={`book__cover ${b.coverUrl ? 'book__cover--image' : ''}`} style={{ background: b.coverColor ?? '#0284C7' }}>
                  {b.coverUrl ? (
                    <img src={b.coverUrl} alt={b.title} className="book__cover-img" loading="lazy" />
                  ) : (
                    <>
                      <BookOpen size={22} className="book__cover-icon" />
                      <span className="book__cover-title">{b.title}</span>
                      <span className="book__cover-author">{b.author}</span>
                    </>
                  )}
                </div>
                <div className="book__body">
                  <span className="book__category">{b.category}</span>
                  <h2 className="book__title">{b.title}</h2>
                  <p className="book__author">
                    {b.author}
                    {b.year && ` · ${b.year}`}
                  </p>
                  {b.isbn && <p className="mono muted">ISBN {b.isbn}</p>}
                  <div className="book__actions">
                    {b.fileUrl ? (
                      <a className="btn btn--secondary btn--sm" href={b.fileUrl} target="_blank" rel="noreferrer">
                        <BookOpen size={14} /> {t('library.read')}
                      </a>
                    ) : (
                      <span className="book__na">{t('library.notAvailable')}</span>
                    )}
                    {canManage && (
                      <button className="btn btn--ghost btn--icon" onClick={() => void remove(b.id)} aria-label={t('common.delete')}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        title={t('library.addBook')}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" type="submit" form="book-form" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="book-form" className="form-grid" onSubmit={submit}>
          <label className="field form-grid--full">
            <span className="field__label">{t('library.bookTitle')}</span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </label>
          <label className="field">
            <span className="field__label">{t('library.author')}</span>
            <input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} required />
          </label>
          <label className="field">
            <span className="field__label">{t('library.category')}</span>
            <input
              className="input"
              list="book-categories"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            />
            <datalist id="book-categories">
              {data?.categories.map((c) => <option key={c.name} value={c.name} />)}
            </datalist>
          </label>
          <label className="field">
            <span className="field__label">{t('library.year')}</span>
            <input className="input" type="number" min={1000} max={2100} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
          </label>
          <label className="field">
            <span className="field__label">{t('library.isbn')}</span>
            <input className="input" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
          </label>
          <label className="field form-grid--full">
            <span className="field__label">{t('library.fileUrl')}</span>
            <input className="input" type="url" placeholder="https://" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} />
          </label>
          <div className="field form-grid--full">
            <span className="field__label">{t('library.coverImage')}</span>
            <ImageUpload value={form.coverUrl} onChange={(url) => setForm((f) => ({ ...f, coverUrl: url }))} maxSide={900} aspect="4 / 3" />
          </div>
          <label className="field">
            <span className="field__label">{t('library.coverColor')}</span>
            <input className="input library__color" type="color" value={form.coverColor} onChange={(e) => setForm({ ...form, coverColor: e.target.value })} />
          </label>
          <label className="field form-grid--full">
            <span className="field__label">{t('library.description')}</span>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
        </form>
      </Modal>
    </div>
  );
}
