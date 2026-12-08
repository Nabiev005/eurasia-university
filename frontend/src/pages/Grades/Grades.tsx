import { Award, BookCheck, GraduationCap, Save, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, EmptyState, KpiCard, SkeletonCards, SkeletonRows } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { coursesApi, getErrorMessage, gradesApi } from '../../services/api';
import type { GroupGradeRow } from '../../services/types';
import { CHART } from '../../styles/chartColors';
import { clampScore, GRADE_SCALE, letterFor, letterTone, MODULE_MAX } from '../../utils/grades';
import './Grades.css';

export default function GradesPage() {
  const { can } = usePermissions();
  return can('grades:read_own') ? <MyGrades /> : <ManageGrades />;
}

/* =================== Студенттин баалары =================== */
function MyGrades() {
  const { t } = useTranslation();
  const { data, loading, error } = useApi(() => gradesApi.my(), []);

  return (
    <div className="page grades">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('grades.title')}</h1>
          <p className="page-header__subtitle">{t('grades.subtitle')}</p>
        </div>
      </header>

      {loading ? (
        <>
          <SkeletonCards count={4} />
          <SkeletonRows rows={6} />
        </>
      ) : error ? (
        <div className="card">
          <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
        </div>
      ) : data && data.rows.length ? (
        <>
          <section className="grid-kpi">
            <KpiCard label={t('grades.gpa')} value={data.gpa.toFixed(2)} suffix=" / 4.0" icon={Star} />
            <KpiCard label={t('grades.earnedCredits')} value={data.earnedCredits} suffix={` / ${data.totalCredits}`} icon={GraduationCap} tone="success" />
            <KpiCard label={t('grades.passedCount')} value={data.rows.filter((r) => r.passed).length} suffix={` / ${data.rows.length}`} icon={BookCheck} />
            <KpiCard
              label={t('grades.total')}
              value={Math.round(data.rows.reduce((s, r) => s + r.total, 0) / data.rows.length)}
              suffix=" / 100"
              icon={Award}
              tone="warning"
            />
          </section>

          <section className="card">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('grades.course')}</th>
                    <th className="num">{t('grades.credits')}</th>
                    <th className="num">{t('grades.module1')}</th>
                    <th className="num">{t('grades.module2')}</th>
                    <th className="num">{t('grades.exam')}</th>
                    <th className="num">{t('grades.total')}</th>
                    <th>{t('grades.letter')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.courseId}>
                      <td>
                        <div className="grades__course">
                          <strong>{r.courseName}</strong>
                          <span className="muted">
                            {r.courseCode}
                            {r.teacher && ` · ${r.teacher}`}
                          </span>
                        </div>
                      </td>
                      <td className="num">{r.credits}</td>
                      <td className="num">
                        <ScoreBar value={r.module1} max={MODULE_MAX.module1} />
                      </td>
                      <td className="num">
                        <ScoreBar value={r.module2} max={MODULE_MAX.module2} />
                      </td>
                      <td className="num">
                        <ScoreBar value={r.exam} max={MODULE_MAX.exam} />
                      </td>
                      <td className="num">
                        <strong>{r.total}</strong>
                      </td>
                      <td>
                        <Badge tone={letterTone(r.letter)}>{r.letter}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grades__bottom">
            <article className="card">
              <header className="card__header">
                <h2 className="card__title">{t('grades.chartTitle')}</h2>
              </header>
              <div className="card__body">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.rows.map((r) => ({ name: r.courseCode, value: r.total }))} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: 12 }} />
                    <Tooltip cursor={{ fill: 'rgba(2,132,199,0.06)' }} contentStyle={{ borderRadius: 10, borderColor: CHART.grid }} />
                    <ReferenceLine y={61} stroke="#D97706" strokeDasharray="4 4" />
                    <Bar dataKey="value" name={t('grades.total')} fill={CHART.primary} radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
            <GradeScale />
          </section>
        </>
      ) : (
        <div className="card">
          <EmptyState icon={GraduationCap} title={t('grades.empty')} />
        </div>
      )}
    </div>
  );
}

function ScoreBar({ value, max }: { value: number; max: number }) {
  return (
    <span className="score-bar">
      <span className="score-bar__value">{value}</span>
      <span className="score-bar__track" aria-hidden>
        <span className="score-bar__fill" style={{ width: `${(value / max) * 100}%` }} />
      </span>
    </span>
  );
}

function GradeScale() {
  const { t } = useTranslation();
  return (
    <article className="card">
      <header className="card__header">
        <h2 className="card__title">{t('grades.scale')}</h2>
      </header>
      <ul className="grades__scale">
        {GRADE_SCALE.map((s) => (
          <li key={s.letter}>
            <Badge tone={letterTone(s.letter)}>{s.letter}</Badge>
            <span>
              {s.min}–{s.max}
            </span>
            <span className="muted">{s.points.toFixed(2)}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =================== Окутуучу / админ: баа коюу =================== */
type EditableRow = GroupGradeRow & { dirty?: boolean };

function ManageGrades() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canEdit = can('grades:manage');

  const courses = useApi(() => coursesApi.list(), []);
  const [courseId, setCourseId] = useState('');
  const [groupId, setGroupId] = useState('');
  const course = courses.data?.find((c) => c.id === courseId);

  useEffect(() => {
    if (!courseId && courses.data?.length) setCourseId(courses.data[0].id);
  }, [courses.data, courseId]);

  useEffect(() => {
    if (course && !course.groups.some((g) => g.id === groupId)) setGroupId(course.groups[0]?.id ?? '');
  }, [course, groupId]);

  const list = useApi(() => gradesApi.list(courseId, groupId), [courseId, groupId], Boolean(courseId && groupId));
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  useEffect(() => {
    setRows(list.data ?? []);
  }, [list.data]);

  const update = (studentId: string, key: 'module1' | 'module2' | 'exam', raw: string) => {
    setRows((rs) =>
      rs.map((r) => {
        if (r.studentId !== studentId) return r;
        const next = { ...r, [key]: clampScore(Number(raw), MODULE_MAX[key]), dirty: true };
        next.total = Math.round((next.module1 + next.module2 + next.exam) * 10) / 10;
        next.letter = letterFor(next.total);
        return next;
      }),
    );
  };

  const save = async (row: EditableRow) => {
    setSavingId(row.studentId);
    try {
      await gradesApi.upsert({ studentId: row.studentId, courseId, module1: row.module1, module2: row.module2, exam: row.exam });
      setRows((rs) => rs.map((r) => (r.studentId === row.studentId ? { ...r, dirty: false } : r)));
      toast.success(t('common.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  const avg = useMemo(() => (rows.length ? Math.round(rows.reduce((s, r) => s + r.total, 0) / rows.length) : 0), [rows]);

  return (
    <div className="page grades">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('grades.title')}</h1>
          <p className="page-header__subtitle">{t('grades.manageSubtitle')}</p>
        </div>
      </header>

      <div className="toolbar">
        <select className="select" value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label={t('grades.course')}>
          {courses.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
        <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label={t('schedule.group')}>
          {course?.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        {rows.length > 0 && (
          <span className="grades__avg">
            {t('dashboard.charts.avgScoreByCourse')}: <strong>{avg}</strong>
          </span>
        )}
      </div>

      <section className="card">
        {!courseId || !groupId ? (
          <EmptyState icon={GraduationCap} title={t('grades.selectHint')} />
        ) : list.loading ? (
          <div className="card__body">
            <SkeletonRows rows={6} />
          </div>
        ) : list.error ? (
          <EmptyState tone="error" title={t('errors.loadFailed')} description={list.error} />
        ) : !rows.length ? (
          <EmptyState title={t('common.noData')} />
        ) : (
          <div className="table-wrap">
            <table className="table grades__edit-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('grades.student')}</th>
                  <th className="num">
                    {t('grades.module1')} <span className="muted">/30</span>
                  </th>
                  <th className="num">
                    {t('grades.module2')} <span className="muted">/30</span>
                  </th>
                  <th className="num">
                    {t('grades.exam')} <span className="muted">/40</span>
                  </th>
                  <th className="num">{t('grades.total')}</th>
                  <th>{t('grades.letter')}</th>
                  {canEdit && <th className="actions" />}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.studentId} className={r.dirty ? 'grades__row--dirty' : ''}>
                    <td className="muted">{i + 1}</td>
                    <td>
                      <div className="grades__course">
                        <strong>{r.fullName}</strong>
                        <span className="mono muted">{r.studentNumber}</span>
                      </div>
                    </td>
                    {(['module1', 'module2', 'exam'] as const).map((key) => (
                      <td key={key} className="num">
                        {canEdit ? (
                          <input
                            className="input input--sm grades__input"
                            type="number"
                            min={0}
                            max={MODULE_MAX[key]}
                            step={0.5}
                            value={r[key]}
                            onChange={(e) => update(r.studentId, key, e.target.value)}
                          />
                        ) : (
                          r[key]
                        )}
                      </td>
                    ))}
                    <td className="num">
                      <strong>{r.total}</strong>
                    </td>
                    <td>
                      <Badge tone={letterTone(r.letter)}>{r.letter}</Badge>
                    </td>
                    {canEdit && (
                      <td className="actions">
                        <button
                          className={`btn btn--sm ${r.dirty ? 'btn--primary' : 'btn--secondary'}`}
                          disabled={!r.dirty || savingId === r.studentId}
                          onClick={() => void save(r)}
                          title={r.dirty ? t('grades.unsaved') : undefined}
                        >
                          <Save size={14} /> {t('grades.saveRow')}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
