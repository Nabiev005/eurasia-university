import { Bug, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { getErrorMessage, systemApi } from '../../services/api';

/** Сервердеги жана колдонуучулардын браузериндеги каталар (өзүбүздүн мониторинг). */
export function ErrorsTab() {
  const { t } = useTranslation();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const { data, loading, error, reload } = useApi(() => systemApi.errors({ page, pageSize: 30 }), [page]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const clear = async () => {
    if (!window.confirm(t('systemErrors.clearConfirm'))) return;
    try {
      await systemApi.clearErrors();
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const cleanup = async () => {
    try {
      const res = await systemApi.cleanup();
      toast.success(t('systemErrors.cleanupDone', res));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <section className="card">
      <div className="admin-panel__toolbar">
        <span className="admin-panel__readonly">{t('systemErrors.hint')}</span>
        <div className="page-header__actions">
          <button className="btn btn--secondary btn--sm" onClick={() => void cleanup()} title={t('systemErrors.cleanupHint')}>
            <Sparkles size={15} /> {t('systemErrors.cleanup')}
          </button>
          {!!data?.items.length && (
            <button className="btn btn--secondary btn--sm" onClick={() => void clear()}>
              <Trash2 size={15} /> {t('systemErrors.clear')}
            </button>
          )}
        </div>
      </div>
      {loading && !data ? (
        <div className="card__body">
          <SkeletonRows rows={6} />
        </div>
      ) : error ? (
        <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
      ) : !data?.items.length ? (
        <EmptyState icon={Bug} title={t('systemErrors.empty')} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('audit.time')}</th>
                  <th>{t('systemErrors.source')}</th>
                  <th>{t('systemErrors.message')}</th>
                  <th>{t('audit.path')}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id} onClick={() => setExpanded((x) => (x === e.id ? null : e.id))} className="admin-error-row">
                    <td className="muted">{formatDate(e.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>
                      <Badge tone={e.source === 'server' ? 'danger' : 'warning'}>{t(`systemErrors.sources.${e.source}`)}</Badge>
                    </td>
                    <td>
                      <strong>{e.message}</strong>
                      {expanded === e.id && (
                        <>
                          {e.stack && <pre className="admin-stack">{e.stack}</pre>}
                          {e.userAgent && <div className="muted">{e.userAgent}</div>}
                        </>
                      )}
                    </td>
                    <td className="mono muted">{e.path ?? '—'}</td>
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
