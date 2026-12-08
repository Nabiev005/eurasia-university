import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, Modal, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { facultiesApi, getErrorMessage, groupsApi } from '../../services/api';
import type { Group } from '../../services/types';

export function GroupsTab() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can('groups:manage');

  const [facultyId, setFacultyId] = useState('');
  const faculties = useApi(() => facultiesApi.list(), []);
  const { data, loading, error, reload } = useApi(() => groupsApi.list(facultyId || undefined), [facultyId]);

  const [editing, setEditing] = useState<Group | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', year: 1, facultyId: '' });
  const [saving, setSaving] = useState(false);

  const openForm = (g?: Group) => {
    setEditing(g ?? null);
    setForm(g ? { name: g.name, year: g.year, facultyId: g.facultyId } : { name: '', year: 1, facultyId: facultyId || faculties.data?.[0]?.id || '' });
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, year: Number(form.year) };
      if (editing) await groupsApi.update(editing.id, body);
      else await groupsApi.create(body);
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
      await groupsApi.remove(id);
      toast.success(t('common.deleted'));
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section className="card">
      <div className="admin-panel__toolbar">
        <div className="admin-panel__filters">
          <select className="select" value={facultyId} onChange={(e) => setFacultyId(e.target.value)} aria-label={t('admin.faculty')}>
            <option value="">{t('common.all')}</option>
            {faculties.data?.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        {canManage && (
          <button className="btn btn--primary" onClick={() => openForm()}>
            <Plus size={18} /> {t('admin.addGroup')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="card__body">
          <SkeletonRows rows={5} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.length ? (
        <EmptyState icon={Layers} title={t('common.noData')} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('admin.name')}</th>
                <th>{t('admin.faculty')}</th>
                <th className="num">{t('admin.year')}</th>
                <th className="num">{t('admin.studentsCount')}</th>
                <th className="num">{t('admin.coursesCount')}</th>
                {canManage && <th className="actions" />}
              </tr>
            </thead>
            <tbody>
              {data.map((g) => (
                <tr key={g.id}>
                  <td>
                    <strong>{g.name}</strong>
                  </td>
                  <td>{g.faculty?.name}</td>
                  <td className="num">{g.year}</td>
                  <td className="num">{g._count?.students ?? 0}</td>
                  <td className="num">{g._count?.courses ?? 0}</td>
                  {canManage && (
                    <td className="actions">
                      <button className="btn btn--ghost btn--icon" onClick={() => openForm(g)} aria-label={t('common.edit')}>
                        <Pencil size={16} />
                      </button>
                      <button className="btn btn--ghost btn--icon" onClick={() => void remove(g.id)} aria-label={t('common.delete')}>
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
        size="sm"
        title={editing ? t('admin.editGroup') : t('admin.addGroup')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" type="submit" form="group-form" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="group-form" className="form" onSubmit={submit}>
          <label className="field">
            <span className="field__label">{t('admin.name')}</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ПИ-1-25" required minLength={2} />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.faculty')}</span>
            <select className="select" value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })} required>
              <option value="">{t('common.select')}</option>
              {faculties.data?.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('admin.year')}</span>
            <select className="select" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </form>
      </Modal>
    </section>
  );
}
