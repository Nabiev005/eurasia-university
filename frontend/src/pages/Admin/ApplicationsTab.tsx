import { Inbox, Mail, Phone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, SkeletonRows, type BadgeTone } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { applicationsApi, getErrorMessage } from '../../services/api';
import type { Application, ApplicationStatus } from '../../services/types';
import { downloadCsv } from '../../utils/csv';

const STATUSES: ApplicationStatus[] = ['NEW', 'CONTACTED', 'ACCEPTED', 'REJECTED'];
const TONE: Record<ApplicationStatus, BadgeTone> = { NEW: 'primary', CONTACTED: 'warning', ACCEPTED: 'success', REJECTED: 'neutral' };

/** Абитуриенттердин онлайн арыздары (ачык сайттагы «Кабыл алуу» формасынан). */
export function ApplicationsTab() {
  const { t } = useTranslation();
  const toast = useToast();
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [page, setPage] = useState(1);
  const { data, setData, loading, error, reload } = useApi(
    () => applicationsApi.list({ status: status || undefined, page, pageSize: 20 }),
    [status, page],
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const update = async (a: Application, body: { status?: ApplicationStatus; note?: string | null }) => {
    try {
      const updated = await applicationsApi.update(a.id, body);
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === a.id ? updated : x)) } : d));
      if (body.status) void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (a: Application) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await applicationsApi.remove(a.id);
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const exportCsv = () =>
    data &&
    downloadCsv('applications.csv', [
      [t('admissions.fullName'), t('admissions.phone'), 'Email', t('admin.faculty'), t('admissions.program'), t('admissions.message'), t('admin.status'), t('applications.date')],
      ...data.items.map((a) => [a.fullName, a.phone, a.email, a.faculty?.name, a.program, a.message, t(`applications.statuses.${a.status}`), formatDate(a.createdAt)]),
    ]);

  return (
    <section className="card">
      <div className="admin-panel__toolbar">
        <div className="chips">
          <button className={`chip ${!status ? 'chip--active' : ''}`} onClick={() => { setStatus(''); setPage(1); }}>
            {t('common.all')}
          </button>
          {STATUSES.map((s) => (
            <button key={s} className={`chip ${status === s ? 'chip--active' : ''}`} onClick={() => { setStatus(s); setPage(1); }}>
              {t(`applications.statuses.${s}`)}
              {data?.counts[s] ? ` · ${data.counts[s]}` : ''}
            </button>
          ))}
        </div>
        {!!data?.items.length && (
          <button className="btn btn--secondary btn--sm" onClick={exportCsv}>
            {t('import.downloadCsv')}
          </button>
        )}
      </div>

      {loading && !data ? (
        <div className="card__body">
          <SkeletonRows rows={6} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.items.length ? (
        <EmptyState icon={Inbox} title={t('applications.empty')} description={t('applications.emptyHint')} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('admissions.fullName')}</th>
                  <th>{t('applications.contacts')}</th>
                  <th>{t('admin.faculty')}</th>
                  <th>{t('admissions.message')}</th>
                  <th>{t('admin.status')}</th>
                  <th>{t('applications.note')}</th>
                  <th className="actions" />
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td className="admin-applicant">
                      <strong>{a.fullName}</strong>
                      <div className="muted">{formatDate(a.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                    <td>
                      <a href={`tel:${a.phone.replace(/[^\d+]/g, '')}`} className="admin-contact">
                        <Phone size={13} /> {a.phone}
                      </a>
                      {a.email && (
                        <a href={`mailto:${a.email}`} className="admin-contact">
                          <Mail size={13} /> {a.email}
                        </a>
                      )}
                    </td>
                    <td>
                      {a.faculty?.name ?? '—'}
                      {a.program && <div className="muted">{a.program}</div>}
                    </td>
                    <td className="admin-message">{a.message ?? '—'}</td>
                    <td>
                      <select
                        className={`select input--sm admin-status admin-status--${TONE[a.status]}`}
                        value={a.status}
                        onChange={(e) => void update(a, { status: e.target.value as ApplicationStatus })}
                        aria-label={t('admin.status')}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {t(`applications.statuses.${s}`)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        className="input input--sm admin-note"
                        defaultValue={a.note ?? ''}
                        placeholder={t('applications.notePlaceholder')}
                        onBlur={(e) => e.target.value !== (a.note ?? '') && void update(a, { note: e.target.value })}
                        maxLength={500}
                      />
                    </td>
                    <td className="actions">
                      <button className="btn btn--ghost btn--icon" onClick={() => void remove(a)} aria-label={t('common.delete')}>
                        <Trash2 size={16} />
                      </button>
                    </td>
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
    </section>
  );
}
