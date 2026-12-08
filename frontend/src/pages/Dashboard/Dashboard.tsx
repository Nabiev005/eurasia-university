import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileClock,
  GraduationCap,
  Layers,
  MapPin,
  School,
  Star,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, EmptyState, KpiCard, Skeleton, SkeletonCards } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../i18n';
import { dashboardApi } from '../../services/api';
import { CHART, STATUS_COLORS } from '../../styles/chartColors';
import './Dashboard.css';

const KPI_META: Record<string, { icon: LucideIcon; tone?: 'primary' | 'success' | 'warning' | 'danger' }> = {
  gpa: { icon: Star },
  credits: { icon: GraduationCap, tone: 'success' },
  attendanceRate: { icon: ClipboardCheck, tone: 'success' },
  pendingRequests: { icon: FileClock, tone: 'warning' },
  myCourses: { icon: BookOpen },
  myStudents: { icon: Users, tone: 'success' },
  lessonsToday: { icon: CalendarClock, tone: 'warning' },
  students: { icon: Users },
  teachers: { icon: UserRound, tone: 'success' },
  groups: { icon: Layers },
  faculties: { icon: School },
  courses: { icon: BookOpen, tone: 'success' },
};

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => dashboardApi.get(), []);

  const statusLabel = (name: string) =>
    data?.pieChart.titleKey === 'requestsByStatus' ? t(`requests.statuses.${name}`) : t(`attendance.statuses.${name}`);

  return (
    <div className="page dashboard">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('dashboard.greeting', { name: user?.firstName })}</h1>
          <p className="page-header__subtitle">
            {t('dashboard.subtitle', { date: formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }) })}
          </p>
        </div>
      </header>

      {error && (
        <div className="card">
          <EmptyState
            tone="error"
            icon={AlertCircle}
            title={t('errors.loadFailed')}
            description={error}
            action={
              <button className="btn btn--secondary" onClick={() => void reload()}>
                {t('common.retry')}
              </button>
            }
          />
        </div>
      )}

      {loading && !data ? (
        <>
          <SkeletonCards count={4} />
          <div className="dashboard__charts">
            <Skeleton height={320} radius="var(--radius-lg)" />
            <Skeleton height={320} radius="var(--radius-lg)" />
          </div>
        </>
      ) : (
        data && (
          <>
            <section className="grid-kpi">
              {data.kpis.map((k) => (
                <KpiCard
                  key={k.key}
                  label={t(`dashboard.kpi.${k.key}`)}
                  value={k.key === 'gpa' ? k.value.toFixed(2) : k.value}
                  suffix={k.key === 'gpa' ? ' / 4.0' : k.suffix}
                  icon={KPI_META[k.key]?.icon}
                  tone={KPI_META[k.key]?.tone}
                />
              ))}
            </section>

            <section className="dashboard__charts">
              <article className="card">
                <header className="card__header">
                  <h2 className="card__title">{t(`dashboard.charts.${data.barChart.titleKey}`)}</h2>
                </header>
                <div className="card__body dashboard__chart">
                  {data.barChart.data.length ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={data.barChart.data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke={CHART.grid} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} />
                        <YAxis tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} allowDecimals={false} />
                        <Tooltip cursor={{ fill: 'rgba(2,132,199,0.06)' }} contentStyle={{ borderRadius: 10, borderColor: CHART.grid }} />
                        <Bar dataKey="value" name={t('common.total')} fill={CHART.primary} radius={[6, 6, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState title={t('dashboard.noChartData')} />
                  )}
                </div>
              </article>

              <article className="card">
                <header className="card__header">
                  <h2 className="card__title">{t(`dashboard.charts.${data.pieChart.titleKey}`)}</h2>
                </header>
                <div className="card__body dashboard__chart">
                  {data.pieChart.data.length ? (
                    <div className="dashboard__pie">
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie data={data.pieChart.data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none">
                            {data.pieChart.data.map((d) => (
                              <Cell key={d.name} fill={STATUS_COLORS[d.name] ?? CHART.primary} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v, name) => [v as number, statusLabel(String(name))]} contentStyle={{ borderRadius: 10, borderColor: CHART.grid }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <ul className="dashboard__legend">
                        {data.pieChart.data.map((d) => (
                          <li key={d.name}>
                            <span className="dashboard__legend-dot" style={{ background: STATUS_COLORS[d.name] ?? CHART.primary }} />
                            <span>{statusLabel(d.name)}</span>
                            <strong>{d.value}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <EmptyState title={t('dashboard.noChartData')} />
                  )}
                </div>
              </article>
            </section>

            <section className={`dashboard__bottom ${data.role === 'ADMIN' || data.role === 'DEAN' ? 'dashboard__bottom--single' : ''}`}>
              {(data.role === 'STUDENT' || data.role === 'TEACHER') && (
                <article className="card">
                  <header className="card__header">
                    <h2 className="card__title">{t('dashboard.today')}</h2>
                    <Link to="/schedule" className="btn btn--ghost btn--sm">
                      {t('nav.schedule')}
                    </Link>
                  </header>
                  <div className="card__body">
                    {data.today.length ? (
                      <ol className="dashboard__lessons">
                        {data.today.map((l) => (
                          <li key={l.id} className="dashboard__lesson">
                            <span className="dashboard__lesson-time">
                              {l.startTime}
                              <small>{l.endTime}</small>
                            </span>
                            <div className="dashboard__lesson-info">
                              <strong>{l.course.name}</strong>
                              <span className="muted">
                                <MapPin size={13} /> {l.room} · {data.role === 'TEACHER' ? l.group.name : l.teacher ? `${l.teacher.lastName} ${l.teacher.firstName[0]}.` : ''}
                              </span>
                            </div>
                            <Badge tone="primary">{t(`lessonType.${l.type}`)}</Badge>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <EmptyState icon={CalendarClock} title={t('dashboard.noLessonsToday')} />
                    )}
                  </div>
                </article>
              )}

              <article className="card">
                <header className="card__header">
                  <h2 className="card__title">{t('dashboard.latestNews')}</h2>
                  <Link to="/news" className="btn btn--ghost btn--sm">
                    {t('dashboard.allNews')}
                  </Link>
                </header>
                <div className="card__body">
                  {data.news.length ? (
                    <ul className="dashboard__news">
                      {data.news.map((n) => (
                        <li key={n.id}>
                          <Link to="/news" className="dashboard__news-item">
                            <span className="dashboard__news-meta">
                              <Badge tone="primary">{t(`news.categories.${n.category}`)}</Badge>
                              <span className="muted">{formatDate(n.createdAt)}</span>
                            </span>
                            <strong>{n.title}</strong>
                            <span className="muted">{n.summary}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState title={t('news.empty')} />
                  )}
                </div>
              </article>
            </section>
          </>
        )
      )}
    </div>
  );
}
