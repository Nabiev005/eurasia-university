import { AlertTriangle, BarChart3, ClipboardCheck, GraduationCap, Layers, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, EmptyState, KpiCard, SkeletonCards, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { analyticsApi } from '../../services/api';
import type { RiskReason } from '../../services/types';
import { downloadCsv } from '../../utils/csv';
import './Analytics.css';

const gpaTone = (gpa: number | null) => (gpa === null ? '' : gpa >= 3 ? 'analytics__good' : gpa >= 2 ? 'analytics__mid' : 'analytics__bad');
const attTone = (rate: number | null) => (rate === null ? '' : rate >= 85 ? 'analytics__good' : rate >= 70 ? 'analytics__mid' : 'analytics__bad');

/** Деканат жана админ үчүн: группалар боюнча GPA, катышуу жана тобокелдеги студенттер. */
export default function AnalyticsPage() {
  const { t } = useTranslation();
  const { data, loading, error } = useApi(() => analyticsApi.get(), []);
  const [reason, setReason] = useState<RiskReason | ''>('');

  const chart = useMemo(
    () => (data?.groups ?? []).filter((g) => g.avgGpa !== null).map((g) => ({ name: g.name, gpa: g.avgGpa })),
    [data],
  );
  const risk = useMemo(() => (data?.atRisk ?? []).filter((r) => !reason || r.reasons.includes(reason)), [data, reason]);

  const exportRisk = () =>
    downloadCsv('at-risk-students.csv', [
      [t('admin.fullName'), t('admin.studentId'), t('admin.group'), 'GPA', t('analytics.attendance'), t('analytics.failed'), t('analytics.reasons')],
      ...risk.map((r) => [
        r.fullName,
        r.studentId,
        r.group,
        r.gpa,
        r.attendance === null ? '' : `${r.attendance}%`,
        r.failed.join(', '),
        r.reasons.map((x) => t(`analytics.reason.${x}`)).join(', '),
      ]),
    ]);

  return (
    <div className="page analytics">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('analytics.title')}</h1>
          <p className="page-header__subtitle">{t('analytics.subtitle')}</p>
        </div>
      </header>

      {loading ? (
        <>
          <SkeletonCards count={4} height={110} />
          <SkeletonRows rows={6} />
        </>
      ) : error || !data ? (
        <div className="card">
          <EmptyState tone="error" title={t('errors.loadFailed')} description={error ?? undefined} />
        </div>
      ) : !data.groups.length ? (
        <div className="card">
          <EmptyState icon={BarChart3} title={t('analytics.empty')} />
        </div>
      ) : (
        <>
          <div className="grid-kpi">
            <KpiCard label={t('analytics.students')} value={data.totals.students} icon={Users} />
            <KpiCard label={t('analytics.groups')} value={data.totals.groups} icon={Layers} />
            <KpiCard label={t('analytics.avgGpa')} value={data.totals.avgGpa?.toFixed(2) ?? '—'} icon={GraduationCap} tone="success" />
            <KpiCard label={t('analytics.attendance')} value={data.totals.attendance ?? '—'} suffix={data.totals.attendance === null ? undefined : '%'} icon={ClipboardCheck} tone="warning" />
            <KpiCard label={t('analytics.atRisk')} value={data.totals.atRisk} icon={AlertTriangle} tone="danger" />
          </div>

          {chart.length > 0 && (
            <section className="card">
              <header className="card__header">
                <h2 className="card__title">{t('analytics.gpaByGroup')}</h2>
              </header>
              <div className="card__body analytics__chart">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 4]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="gpa" name="GPA" fill="#1E88E5" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          <section className="card">
            <header className="card__header">
              <h2 className="card__title">{t('analytics.byGroup')}</h2>
            </header>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('admin.group')}</th>
                    <th>{t('admin.faculty')}</th>
                    <th>{t('analytics.students')}</th>
                    <th>{t('analytics.avgGpa')}</th>
                    <th>{t('analytics.attendance')}</th>
                    <th>{t('analytics.atRisk')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.groups.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <strong>{g.name}</strong> <span className="muted">· {t('analytics.year', { year: g.year })}</span>
                      </td>
                      <td>{g.faculty.code}</td>
                      <td>{g.students}</td>
                      <td className={gpaTone(g.avgGpa)}>{g.avgGpa?.toFixed(2) ?? '—'}</td>
                      <td className={attTone(g.attendance)}>{g.attendance === null ? '—' : `${g.attendance}%`}</td>
                      <td>{g.atRisk ? <Badge tone="danger">{g.atRisk}</Badge> : <span className="muted">0</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <header className="card__header analytics__risk-header">
              <div>
                <h2 className="card__title">{t('analytics.atRiskTitle')}</h2>
                <p className="muted analytics__thresholds">
                  {t('analytics.thresholds', { gpa: data.thresholds.gpa, attendance: data.thresholds.attendance })}
                </p>
              </div>
              <div className="page-header__actions">
                <div className="chips">
                  <button className={`chip ${!reason ? 'chip--active' : ''}`} onClick={() => setReason('')}>
                    {t('common.all')}
                  </button>
                  {(['LOW_GPA', 'LOW_ATTENDANCE', 'FAILED_COURSES'] as RiskReason[]).map((r) => (
                    <button key={r} className={`chip ${reason === r ? 'chip--active' : ''}`} onClick={() => setReason(r)}>
                      {t(`analytics.reason.${r}`)}
                    </button>
                  ))}
                </div>
                {risk.length > 0 && (
                  <button className="btn btn--secondary btn--sm" onClick={exportRisk}>
                    {t('import.downloadCsv')}
                  </button>
                )}
              </div>
            </header>
            {!risk.length ? (
              <EmptyState icon={GraduationCap} title={t('analytics.noRisk')} />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('admin.fullName')}</th>
                      <th>{t('admin.group')}</th>
                      <th>GPA</th>
                      <th>{t('analytics.attendance')}</th>
                      <th>{t('analytics.reasons')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {risk.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.fullName}</strong>
                          {r.studentId && <div className="muted mono">{r.studentId}</div>}
                        </td>
                        <td>{r.group}</td>
                        <td className={gpaTone(r.gpa)}>{r.gpa.toFixed(2)}</td>
                        <td className={attTone(r.attendance)}>{r.attendance === null ? '—' : `${r.attendance}%`}</td>
                        <td>
                          <div className="analytics__reasons">
                            {r.reasons.map((x) => (
                              <Badge key={x} tone={x === 'FAILED_COURSES' ? 'danger' : 'warning'}>
                                {t(`analytics.reason.${x}`)}
                              </Badge>
                            ))}
                          </div>
                          {r.failed.length > 0 && <div className="muted analytics__failed">{r.failed.join(', ')}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
