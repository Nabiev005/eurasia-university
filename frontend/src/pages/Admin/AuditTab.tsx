import { History } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, SkeletonRows, type BadgeTone } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { formatDate } from '../../i18n';
import { systemApi } from '../../services/api';

const ENTITIES = ['users', 'news', 'grades', 'attendance', 'requests', 'courses', 'groups', 'faculties', 'schedule', 'library', 'applications', 'auth'];

const tone = (action: string): BadgeTone => (action === 'DELETE' ? 'danger' : action === 'CREATE' ? 'success' : action === 'UPDATE' ? 'primary' : 'warning');

/** Аракеттердин журналы: ким, качан, эмнени өзгөрттү. */
export function AuditTab() {
  const { t } = useTranslation();
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(() => systemApi.audit({ entity: entity || undefined, page, pageSize: 50 }), [entity, page]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="card">
      <div className="admin-panel__toolbar">
        <div className="admin-panel__filters">
          <select className="select" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} aria-label={t('audit.entity')}>
            <option value="">{t('audit.allEntities')}</option>
            {ENTITIES.map((e) => (
              <option key={e} value={e}>
                {t(`audit.entities.${e}`, { defaultValue: e })}
              </option>
            ))}
          </select>
        </div>
        <span className="admin-panel__readonly">{t('audit.hint')}</span>
      </div>
      {loading && !data ? (
        <div className="card__body">
          <SkeletonRows rows={8} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.items.length ? (
        <EmptyState icon={History} title={t('audit.empty')} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('audit.time')}</th>
                  <th>{t('audit.actor')}</th>
                  <th>{t('audit.action')}</th>
                  <th>{t('audit.entity')}</th>
                  <th>{t('audit.path')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td className="muted">{formatDate(a.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                    <td>
                      {a.actor ? (
                        <>
                          {a.actor.lastName} {a.actor.firstName}
                          <div className="muted">{t(`roles.${a.actor.role}`)}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <Badge tone={tone(a.action)}>{t(`audit.actions.${a.action}`, { defaultValue: a.action })}</Badge>
                    </td>
                    <td>{t(`audit.entities.${a.entity}`, { defaultValue: a.entity })}</td>
                    <td className="mono muted">
                      {a.method} {a.path}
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
