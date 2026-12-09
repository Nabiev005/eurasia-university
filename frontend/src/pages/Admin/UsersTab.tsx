import { FileSpreadsheet, KeyRound, Pencil, Plus, Search, ShieldOff, Trash2, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, Badge, EmptyState, Modal, SkeletonRows, type BadgeTone } from '../../components/ui';
import { formatDate } from '../../i18n';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { facultiesApi, getErrorMessage, groupsApi, usersApi, type UserPayload } from '../../services/api';
import type { Role, User } from '../../services/types';
import { printCredentials } from '../../utils/printCredentials';
import { ImportUsersModal } from './ImportUsersModal';

const ROLES: Role[] = ['STUDENT', 'TEACHER', 'DEAN', 'ADMIN'];
const ROLE_TONE: Record<Role, BadgeTone> = { STUDENT: 'primary', TEACHER: 'success', DEAN: 'warning', ADMIN: 'danger' };
const PAGE_SIZE = 20;

const emptyForm: UserPayload = {
  email: '',
  login: '',
  password: '',
  firstName: '',
  lastName: '',
  middleName: '',
  role: 'STUDENT',
  phone: '',
  studentId: '',
  groupId: '',
  facultyId: '',
  isActive: true,
};

export function UsersTab() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can('users:manage');

  const [role, setRole] = useState<Role | ''>('');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [query]);

  const { data, loading, error, reload } = useApi(
    () => usersApi.list({ role: role || undefined, q: q || undefined, page, pageSize: PAGE_SIZE }),
    [role, q, page],
  );
  const groups = useApi(() => groupsApi.list(), [], canManage);
  const faculties = useApi(() => facultiesApi.list(), [], canManage);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const [editing, setEditing] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<UserPayload>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  /** Жаңыланган сырсөз — бир гана жолу көрсөтүлөт */
  const [newSecret, setNewSecret] = useState<{ user: User; login: string; password: string } | null>(null);

  const resetPassword = async (u: User) => {
    if (!window.confirm(t('admin.resetPasswordConfirm', { name: `${u.lastName} ${u.firstName}` }))) return;
    try {
      const res = await usersApi.resetPassword(u.id);
      setNewSecret({ user: u, ...res });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const resetTotp = async (u: User & { totpEnabled?: boolean }) => {
    if (!window.confirm(t('admin.reset2faConfirm', { name: `${u.lastName} ${u.firstName}` }))) return;
    try {
      await usersApi.resetTotp(u.id);
      toast.success(t('admin.reset2faDone'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openForm = (u?: User) => {
    setEditing(u ?? null);
    setForm(
      u
        ? {
            email: u.email ?? '',
            login: u.login ?? '',
            password: '',
            firstName: u.firstName,
            lastName: u.lastName,
            middleName: u.middleName ?? '',
            role: u.role,
            phone: u.phone ?? '',
            studentId: u.studentId ?? '',
            groupId: u.groupId ?? '',
            facultyId: u.facultyId ?? '',
            isActive: u.isActive,
          }
        : emptyForm,
    );
    setOpen(true);
  };

  const set = <K extends keyof UserPayload>(key: K, value: UserPayload[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const isStudent = form.role === 'STUDENT';
    const body: UserPayload = {
      ...form,
      groupId: isStudent ? form.groupId : '',
      studentId: isStudent ? form.studentId : '',
      facultyId: isStudent ? '' : form.facultyId,
    };
    if (!body.password) delete body.password;
    try {
      if (editing) await usersApi.update(editing.id, body);
      else await usersApi.create(body);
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
      await usersApi.remove(id);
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
          <div className="search-input">
            <Search size={18} />
            <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.searchUsers')} aria-label={t('common.search')} />
          </div>
          <select
            className="select"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as Role | '');
              setPage(1);
            }}
            aria-label={t('admin.role')}
          >
            <option value="">{t('admin.allRoles')}</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`roles.${r}`)}
              </option>
            ))}
          </select>
        </div>
        {canManage && (
          <div className="page-header__actions">
            <button className="btn btn--secondary" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet size={18} /> {t('import.button')}
            </button>
            <button className="btn btn--primary" onClick={() => openForm()}>
              <Plus size={18} /> {t('admin.addUser')}
            </button>
          </div>
        )}
      </div>

      {loading && !data ? (
        <div className="card__body">
          <SkeletonRows rows={8} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.items.length ? (
        <EmptyState icon={Users} title={t('common.noData')} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('admin.fullName')}</th>
                  <th>{t('admin.role')}</th>
                  <th>
                    {t('admin.group')} / {t('admin.faculty')}
                  </th>
                  <th>{t('admin.studentId')}</th>
                  <th>{t('admin.status')}</th>
                  <th>{t('admin.lastLogin')}</th>
                  {canManage && <th className="actions" />}
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="admin-person">
                        <Avatar className="admin-person__avatar" firstName={u.firstName} lastName={u.lastName} avatarUrl={u.avatarUrl} />
                        <div className="admin-person__info">
                          <strong>
                            {u.lastName} {u.firstName}
                          </strong>
                          <span>{[u.login, u.email].filter(Boolean).join(' · ')}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge tone={ROLE_TONE[u.role]}>{t(`roles.${u.role}`)}</Badge>
                    </td>
                    <td>{u.group?.name ?? u.faculty?.name ?? '—'}</td>
                    <td className="mono">{u.studentId ?? '—'}</td>
                    <td>
                      <Badge tone={u.isActive ? 'success' : 'neutral'}>{u.isActive ? t('admin.active') : t('admin.inactive')}</Badge>
                    </td>
                    <td className="muted">{u.lastLoginAt ? formatDate(u.lastLoginAt) : t('admin.neverLoggedIn')}</td>
                    {canManage && (
                      <td className="actions">
                        {u.login && (
                          <button className="btn btn--ghost btn--icon" onClick={() => void resetPassword(u)} title={t('admin.resetPassword')} aria-label={t('admin.resetPassword')}>
                            <KeyRound size={16} />
                          </button>
                        )}
                        <button className="btn btn--ghost btn--icon" onClick={() => void resetTotp(u)} title={t('admin.reset2fa')} aria-label={t('admin.reset2fa')}>
                          <ShieldOff size={16} />
                        </button>
                        <button className="btn btn--ghost btn--icon" onClick={() => openForm(u)} aria-label={t('common.edit')}>
                          <Pencil size={16} />
                        </button>
                        <button className="btn btn--ghost btn--icon" onClick={() => void remove(u.id)} aria-label={t('common.delete')}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-panel__pagination">
            <span>{t('admin.pageOf', { page, pages, total: data.total })}</span>
            <div>
              <button className="btn btn--secondary btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                {t('admin.prev')}
              </button>
              <button className="btn btn--secondary btn--sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                {t('admin.next')}
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={open}
        size="lg"
        title={editing ? t('admin.editUser') : t('admin.addUser')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" type="submit" form="user-form" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="user-form" className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field__label">{t('admin.lastName')}</span>
            <input className="input" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} required />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.firstName')}</span>
            <input className="input" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} required />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.middleName')}</span>
            <input className="input" value={form.middleName ?? ''} onChange={(e) => set('middleName', e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.phone')}</span>
            <input className="input" type="tel" value={form.phone ?? ''} onChange={(e) => set('phone', e.target.value)} placeholder="+996" />
          </label>
          <label className="field">
            <span className="field__label">{t('admin.login')}</span>
            <input
              className="input mono"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={form.login ?? ''}
              onChange={(e) => set('login', e.target.value.toLowerCase())}
              placeholder="a.asanov"
              pattern="[a-z0-9._\-]{3,40}"
            />
            <span className="field__hint">{t('admin.loginHint')}</span>
          </label>
          <label className="field">
            <span className="field__label">{t('admin.password')}</span>
            <input
              className="input"
              type="text"
              autoComplete="new-password"
              value={form.password ?? ''}
              onChange={(e) => set('password', e.target.value)}
              minLength={8}
              required={Boolean(form.login) && !editing?.login}
            />
            <span className="field__hint">{editing?.login ? t('admin.passwordKeep') : t('admin.passwordHint')}</span>
          </label>
          <label className="field form-grid--full">
            <span className="field__label">{t('admin.email')}</span>
            <input
              className="input"
              type="email"
              autoComplete="off"
              value={form.email ?? ''}
              onChange={(e) => set('email', e.target.value)}
              placeholder="name@gmail.com"
            />
            <span className="field__hint">{t('admin.emailHint')}</span>
          </label>
          <label className="field">
            <span className="field__label">{t('admin.role')}</span>
            <select className="select" value={form.role} onChange={(e) => set('role', e.target.value as Role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </select>
          </label>
          {form.role === 'STUDENT' ? (
            <>
              <label className="field">
                <span className="field__label">{t('admin.group')}</span>
                <select className="select" value={form.groupId ?? ''} onChange={(e) => set('groupId', e.target.value)}>
                  <option value="">{t('common.notSet')}</option>
                  {groups.data?.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field__label">{t('admin.studentId')}</span>
                <input
                  className="input mono"
                  value={form.studentId ?? ''}
                  onChange={(e) => set('studentId', e.target.value.toUpperCase())}
                  required
                />
                <span className="field__hint">{t('admin.studentIdHint')}</span>
              </label>
            </>
          ) : (
            <label className="field">
              <span className="field__label">{t('admin.faculty')}</span>
              <select className="select" value={form.facultyId ?? ''} onChange={(e) => set('facultyId', e.target.value)}>
                <option value="">{t('common.notSet')}</option>
                {faculties.data?.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="checkbox form-grid--full">
            <input type="checkbox" checked={form.isActive ?? true} onChange={(e) => set('isActive', e.target.checked)} />
            {t('admin.isActive')}
          </label>
        </form>
      </Modal>
      <ImportUsersModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onDone={() => void reload()}
        groups={groups.data ?? []}
        faculties={faculties.data ?? []}
      />

      <Modal
        open={Boolean(newSecret)}
        size="sm"
        title={t('admin.newPasswordTitle')}
        onClose={() => setNewSecret(null)}
        footer={
          <>
            <button
              className="btn btn--secondary"
              onClick={() =>
                newSecret &&
                printCredentials(
                  [
                    {
                      fullName: `${newSecret.user.lastName} ${newSecret.user.firstName}`,
                      group: newSecret.user.group?.name,
                      studentId: newSecret.user.studentId,
                      login: newSecret.login,
                      password: newSecret.password,
                    },
                  ],
                  {
                    title: t('import.printTitle'),
                    site: t('import.printSite'),
                    login: t('auth.login'),
                    password: t('auth.password'),
                    group: t('admin.group'),
                    studentId: t('admin.studentId'),
                    note: t('import.printNote'),
                  },
                )
              }
            >
              {t('import.print')}
            </button>
            <button className="btn btn--primary" onClick={() => setNewSecret(null)}>
              {t('common.close')}
            </button>
          </>
        }
      >
        {newSecret && (
          <div className="admin-secret">
            <span>
              {newSecret.user.lastName} {newSecret.user.firstName}
            </span>
            <span>
              {t('auth.login')}: <b className="mono">{newSecret.login}</b>
            </span>
            <span>
              {t('auth.password')}: <b className="mono">{newSecret.password}</b>
            </span>
            <span className="muted">{t('import.passwordsOnce')}</span>
          </div>
        )}
      </Modal>
    </section>
  );
}
