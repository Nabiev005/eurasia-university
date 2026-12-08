import { Pencil, Plus, School, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, Modal, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { facultiesApi, getErrorMessage } from '../../services/api';
import type { Faculty } from '../../services/types';

const empty = { name: '', code: '', deanName: '', description: '' };

export function FacultiesTab() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can('faculties:manage');
  const { data, loading, error, reload } = useApi(() => facultiesApi.list(), []);

  const [editing, setEditing] = useState<Faculty | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const openForm = (f?: Faculty) => {
    setEditing(f ?? null);
    setForm(f ? { name: f.name, code: f.code, deanName: f.deanName ?? '', description: f.description ?? '' } : empty);
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) await facultiesApi.update(editing.id, form);
      else await facultiesApi.create(form);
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
      await facultiesApi.remove(id);
      toast.success(t('common.deleted'));
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section className="card">
      <div className="admin-panel__toolbar">
        <span className="admin-panel__readonly">{!canManage && t('admin.readOnly')}</span>
        {canManage && (
          <button className="btn btn--primary" onClick={() => openForm()}>
            <Plus size={18} /> {t('admin.addFaculty')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="card__body">
          <SkeletonRows rows={4} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.length ? (
        <EmptyState icon={School} title={t('common.noData')} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('admin.code')}</th>
                <th>{t('admin.name')}</th>
                <th>{t('admin.deanName')}</th>
                <th className="num">{t('admin.groupsCount')}</th>
                <th className="num">{t('admin.coursesCount')}</th>
                {canManage && <th className="actions" />}
              </tr>
            </thead>
            <tbody>
              {data.map((f) => (
                <tr key={f.id}>
                  <td>
                    <span className="admin-code">{f.code}</span>
                  </td>
                  <td>
                    <strong>{f.name}</strong>
                    {f.description && <div className="muted">{f.description}</div>}
                  </td>
                  <td>{f.deanName ?? '—'}</td>
                  <td className="num">{f._count?.groups ?? 0}</td>
                  <td className="num">{f._count?.courses ?? 0}</td>
                  {canManage && (
                    <td className="actions">
                      <button className="btn btn--ghost btn--icon" onClick={() => openForm(f)} aria-label={t('common.edit')}>
                        <Pencil size={16} />
                      </button>
                      <button className="btn btn--ghost btn--icon" onClick={() => void remove(f.id)} aria-label={t('common.delete')}>
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title={editing ? t('admin.editFaculty') : t('admin.addFaculty')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" type="submit" form="faculty-form" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="faculty-form" className="form-grid" onSubmit={submit}>
          <label className="field form-grid--full">
            <span className="field__label">{t('admin.name')}</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.code')}</span>
            <input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required minLength={2} maxLength={16} />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.deanName')}</span>
            <input className="input" value={form.deanName} onChange={(e) => setForm({ ...form, deanName: e.target.value })} />
          </label>
          <label className="field form-grid--full">
            <span className="field__label">{t('admin.description')}</span>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
        </form>
      </Modal>
    </section>
  );
}
