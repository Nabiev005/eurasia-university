import { BookOpen, ClipboardList, ExternalLink, FileText, Link2, Paperclip, Plus, Trash2, UserRound, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Drawer, EmptyState, SkeletonCards, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { coursesApi, getErrorMessage } from '../../services/api';
import type { Course, MaterialType } from '../../services/types';
import './Courses.css';

const MATERIAL_ICONS = { LECTURE: FileText, ASSIGNMENT: ClipboardList, LINK: Link2, FILE: Paperclip };
const MATERIAL_TYPES: MaterialType[] = ['LECTURE', 'ASSIGNMENT', 'LINK', 'FILE'];

export default function CoursesPage() {
  const { t } = useTranslation();
  const { data, loading, error } = useApi(() => coursesApi.list(), []);
  const [selected, setSelected] = useState<Course | null>(null);

  return (
    <div className="page courses">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('courses.title')}</h1>
          <p className="page-header__subtitle">{t('courses.subtitle')}</p>
        </div>
      </header>

      {loading ? (
        <SkeletonCards count={6} height={180} />
      ) : error ? (
        <div className="card">
          <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
        </div>
      ) : !data?.length ? (
        <div className="card">
          <EmptyState icon={BookOpen} title={t('courses.empty')} />
        </div>
      ) : (
        <div className="grid-cards">
          {data.map((c) => (
            <button key={c.id} type="button" className="course-card" onClick={() => setSelected(c)}>
              <div className="course-card__top">
                <span className="course-card__code">{c.code}</span>
                <Badge tone="neutral">{t('courses.semester', { count: c.semester })}</Badge>
              </div>
              <h2 className="course-card__title">{c.name}</h2>
              {c.description && <p className="course-card__desc">{c.description}</p>}
              <div className="course-card__meta">
                {c.teacher && (
                  <span>
                    <UserRound size={14} /> {c.teacher.lastName} {c.teacher.firstName}
                  </span>
                )}
                <span>
                  <Users size={14} /> {c.groups.map((g) => g.name).join(', ') || '—'}
                </span>
              </div>
              <div className="course-card__footer">
                <span>{t('courses.credits', { count: c.credits })}</span>
                <span className="course-card__materials">
                  <FileText size={14} /> {t('courses.materialsCount', { count: c._count.materials })}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && <CourseDrawer course={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function CourseDrawer({ course, onClose }: { course: Course; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { user } = useAuth();
  const { can, role } = usePermissions();
  const detail = useApi(() => coursesApi.get(course.id), [course.id]);
  const canEdit = can('courses:manage') && (role === 'ADMIN' || role === 'DEAN' || course.teacherId === user?.id);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'LECTURE' as MaterialType, url: '', description: '' });
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await coursesApi.addMaterial(course.id, form);
      toast.success(t('common.saved'));
      setForm({ title: '', type: 'LECTURE', url: '', description: '' });
      setShowForm(false);
      void detail.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (materialId: string) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await coursesApi.removeMaterial(course.id, materialId);
      toast.success(t('common.deleted'));
      void detail.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const materials = detail.data?.materials ?? [];

  return (
    <Drawer open title={course.name} subtitle={`${course.code} · ${t('courses.credits', { count: course.credits })}`} onClose={onClose}>
      <div className="course-drawer">
        {course.description && <p className="course-drawer__desc">{course.description}</p>}

        <div className="course-drawer__section-head">
          <h3>{t('courses.materials')}</h3>
          {canEdit && !showForm && (
            <button className="btn btn--secondary btn--sm" onClick={() => setShowForm(true)}>
              <Plus size={14} /> {t('courses.addMaterial')}
            </button>
          )}
        </div>

        {showForm && (
          <form className="form course-drawer__form" onSubmit={submit}>
            <label className="field">
              <span className="field__label">{t('courses.materialTitle')}</span>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} />
            </label>
            <label className="field">
              <span className="field__label">{t('courses.materialType')}</span>
              <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as MaterialType })}>
                {MATERIAL_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {t(`courses.materialTypes.${tp}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field__label">{t('courses.url')}</span>
              <input className="input" type="url" placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            </label>
            <label className="field">
              <span className="field__label">{t('courses.description')}</span>
              <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <div className="course-drawer__form-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setShowForm(false)}>
                {t('common.cancel')}
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? t('common.saving') : t('common.save')}
              </button>
            </div>
          </form>
        )}

        {detail.loading ? (
          <SkeletonRows rows={4} />
        ) : !materials.length ? (
          <EmptyState icon={FileText} title={t('courses.noMaterials')} />
        ) : (
          <ul className="materials">
            {materials.map((m) => {
              const Icon = MATERIAL_ICONS[m.type] ?? FileText;
              return (
                <li key={m.id} className="materials__item">
                  <span className={`materials__icon materials__icon--${m.type.toLowerCase()}`}>
                    <Icon size={18} />
                  </span>
                  <div className="materials__body">
                    <strong>{m.title}</strong>
                    {m.description && <p>{m.description}</p>}
                    <span className="muted">
                      {t(`courses.materialTypes.${m.type}`)} · {formatDate(m.createdAt)}
                    </span>
                  </div>
                  <div className="materials__actions">
                    {m.url && (
                      <a className="btn btn--ghost btn--icon" href={m.url} target="_blank" rel="noreferrer" aria-label={t('common.open')}>
                        <ExternalLink size={16} />
                      </a>
                    )}
                    {canEdit && (
                      <button className="btn btn--ghost btn--icon" onClick={() => void remove(m.id)} aria-label={t('common.delete')}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Drawer>
  );
}
