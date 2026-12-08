import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, Modal, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { coursesApi, facultiesApi, getErrorMessage, groupsApi, usersApi, type CoursePayload } from '../../services/api';
import type { Course } from '../../services/types';

const empty: CoursePayload = { name: '', code: '', credits: 3, semester: 1, description: '', facultyId: '', teacherId: '', groupIds: [] };

export function CoursesTab() {
  const { t } = useTranslation();
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => coursesApi.list(), []);
  const faculties = useApi(() => facultiesApi.list(), []);
  const groups = useApi(() => groupsApi.list(), []);
  const teachers = useApi(() => usersApi.list({ role: 'TEACHER', pageSize: 100 }), []);

  const [editing, setEditing] = useState<Course | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CoursePayload>(empty);
  const [saving, setSaving] = useState(false);

  const openForm = (c?: Course) => {
    setEditing(c ?? null);
    setForm(
      c
        ? {
            name: c.name,
            code: c.code,
            credits: c.credits,
            semester: c.semester,
            description: c.description ?? '',
            facultyId: c.facultyId ?? '',
            teacherId: c.teacherId ?? '',
            groupIds: c.groups.map((g) => g.id),
          }
        : empty,
    );
    setOpen(true);
  };

  const toggleGroup = (id: string) =>
    setForm((f) => ({ ...f, groupIds: f.groupIds.includes(id) ? f.groupIds.filter((g) => g !== id) : [...f.groupIds, id] }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, credits: Number(form.credits), semester: Number(form.semester) };
      if (editing) await coursesApi.update(editing.id, body);
      else await coursesApi.create(body);
      toast.success(t('common.saved'));
      setOpen(false);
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
      await coursesApi.remove(id);
      toast.success(t('common.deleted'));
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section className="card">
      <div className="admin-panel__toolbar">
        <span />
        <button className="btn btn--primary" onClick={() => openForm()}>
          <Plus size={18} /> {t('admin.addCourse')}
        </button>
      </div>

      {loading ? (
        <div className="card__body">
          <SkeletonRows rows={5} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.length ? (
        <EmptyState icon={BookOpen} title={t('courses.empty')} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('admin.code')}</th>
                <th>{t('admin.name')}</th>
                <th>{t('admin.teacher')}</th>
                <th>{t('admin.groups')}</th>
                <th className="num">{t('admin.credits')}</th>
                <th className="num">{t('admin.semester')}</th>
                <th className="actions" />
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="admin-code">{c.code}</span>
                  </td>
                  <td>
                    <strong>{c.name}</strong>
                  </td>
                  <td>{c.teacher ? `${c.teacher.lastName} ${c.teacher.firstName}` : '—'}</td>
                  <td className="muted">{c.groups.map((g) => g.name).join(', ') || '—'}</td>
                  <td className="num">{c.credits}</td>
                  <td className="num">{c.semester}</td>
                  <td className="actions">
                    <button className="btn btn--ghost btn--icon" onClick={() => openForm(c)} aria-label={t('common.edit')}>
                      <Pencil size={16} />
                    </button>
                    <button className="btn btn--ghost btn--icon" onClick={() => void remove(c.id)} aria-label={t('common.delete')}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        size="lg"
        title={editing ? t('admin.editCourse') : t('admin.addCourse')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" type="submit" form="course-form" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="course-form" className="form-grid" onSubmit={submit}>
          <label className="field form-grid--full">
            <span className="field__label">{t('admin.name')}</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.code')}</span>
            <input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required minLength={2} maxLength={20} />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.faculty')}</span>
            <select className="select" value={form.facultyId ?? ''} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}>
              <option value="">{t('common.notSet')}</option>
              {faculties.data?.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('admin.credits')}</span>
            <input className="input" type="number" min={1} max={12} value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} required />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.semester')}</span>
            <input className="input" type="number" min={1} max={12} value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })} required />
          </label>
          <label className="field form-grid--full">
            <span className="field__label">{t('admin.teacher')}</span>
            <select className="select" value={form.teacherId ?? ''} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
              <option value="">{t('common.notSet')}</option>
              {teachers.data?.items.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.lastName} {u.firstName}
                </option>
              ))}
            </select>
          </label>
          <div className="field form-grid--full">
            <span className="field__label">{t('admin.groups')}</span>
            <div className="admin-groups-picker">
              {groups.data?.map((g) => (
                <label key={g.id} className="checkbox">
                  <input type="checkbox" checked={form.groupIds.includes(g.id)} onChange={() => toggleGroup(g.id)} />
                  {g.name}
                </label>
              ))}
            </div>
          </div>
          <label className="field form-grid--full">
            <span className="field__label">{t('admin.description')}</span>
            <textarea className="textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
        </form>
      </Modal>
    </section>
  );
}
