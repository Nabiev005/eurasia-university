import { CalendarCheck, CheckCheck, ClipboardCheck, Clock, Save, ShieldCheck, UserX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, KpiCard, SkeletonCards, SkeletonRows, type BadgeTone } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { attendanceApi, coursesApi, getErrorMessage } from '../../services/api';
import type { AttendanceRow, AttendanceStatus } from '../../services/types';
import './Attendance.css';

const STATUSES: AttendanceStatus[] = ['PRESENT', 'LATE', 'EXCUSED', 'ABSENT'];
const STATUS_TONE: Record<AttendanceStatus, BadgeTone> = { PRESENT: 'success', LATE: 'warning', EXCUSED: 'neutral', ABSENT: 'danger' };
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function AttendancePage() {
  const { can } = usePermissions();
  return can('attendance:read_own') ? <MyAttendance /> : <AttendanceJournal />;
}

/* =================== Студент =================== */
function MyAttendance() {
  const { t } = useTranslation();
  const { data, loading, error } = useApi(() => attendanceApi.my(), []);

  return (
    <div className="page attendance">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('attendance.title')}</h1>
          <p className="page-header__subtitle">{t('attendance.subtitle')}</p>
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
      ) : !data || !data.recent.length ? (
        <div className="card">
          <EmptyState icon={ClipboardCheck} title={t('attendance.empty')} />
        </div>
      ) : (
        <>
          <section className="grid-kpi">
            <KpiCard label={t('attendance.rate')} value={data.rate} suffix="%" icon={CalendarCheck} tone={data.rate >= 80 ? 'success' : 'warning'} />
            <KpiCard label={t('attendance.statuses.ABSENT')} value={data.summary.ABSENT} icon={UserX} tone="danger" />
            <KpiCard label={t('attendance.statuses.LATE')} value={data.summary.LATE} icon={Clock} tone="warning" />
            <KpiCard label={t('attendance.statuses.EXCUSED')} value={data.summary.EXCUSED} icon={ShieldCheck} />
          </section>

          <section className="attendance__grid">
            <article className="card">
              <header className="card__header">
                <h2 className="card__title">{t('attendance.byCourse')}</h2>
              </header>
              <ul className="attendance__courses">
                {data.courses.map((c) => (
                  <li key={c.courseId}>
                    <div className="attendance__course-head">
                      <strong>{c.courseName}</strong>
                      <span className={c.rate >= 80 ? 'attendance__rate--ok' : 'attendance__rate--low'}>{c.rate}%</span>
                    </div>
                    <div className="attendance__progress" aria-hidden>
                      <span style={{ width: `${c.rate}%` }} className={c.rate >= 80 ? '' : 'attendance__progress--low'} />
                    </div>
                    <span className="muted attendance__course-meta">
                      {t('attendance.lessons')}: {c.total} · {t('attendance.absences')}: {c.absent}
                    </span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="card">
              <header className="card__header">
                <h2 className="card__title">{t('attendance.recent')}</h2>
              </header>
              <div className="table-wrap attendance__recent">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('attendance.date')}</th>
                      <th>{t('attendance.course')}</th>
                      <th>{t('attendance.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.map((r) => (
                      <tr key={r.id}>
                        <td className="attendance__date">{formatDate(r.date, { day: '2-digit', month: 'short' })}</td>
                        <td>{r.course.name}</td>
                        <td>
                          <Badge tone={STATUS_TONE[r.status]}>{t(`attendance.statuses.${r.status}`)}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        </>
      )}
    </div>
  );
}

/* =================== Окутуучу: журнал =================== */
function AttendanceJournal() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can } = usePermissions();
  const canEdit = can('attendance:manage');

  const courses = useApi(() => coursesApi.list(), []);
  const [courseId, setCourseId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [date, setDate] = useState(todayIso());
  const course = courses.data?.find((c) => c.id === courseId);

  useEffect(() => {
    if (!courseId && courses.data?.length) setCourseId(courses.data[0].id);
  }, [courses.data, courseId]);
  useEffect(() => {
    if (course && !course.groups.some((g) => g.id === groupId)) setGroupId(course.groups[0]?.id ?? '');
  }, [course, groupId]);

  const list = useApi(() => attendanceApi.list(courseId, groupId, date), [courseId, groupId, date], Boolean(courseId && groupId && date));
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setRows(list.data ?? []);
    setDirty(false);
  }, [list.data]);

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setRows((rs) => rs.map((r) => (r.studentId === studentId ? { ...r, status } : r)));
    setDirty(true);
  };

  const markAll = () => {
    setRows((rs) => rs.map((r) => ({ ...r, status: 'PRESENT' })));
    setDirty(true);
  };

  const save = async () => {
    const records = rows.filter((r) => r.status).map((r) => ({ studentId: r.studentId, status: r.status as AttendanceStatus }));
    if (!records.length) return;
    setSaving(true);
    try {
      await attendanceApi.bulk({ courseId, date, records });
      setDirty(false);
      toast.success(t('common.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const counts = STATUSES.map((s) => ({ status: s, count: rows.filter((r) => r.status === s).length }));

  return (
    <div className="page attendance">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('attendance.title')}</h1>
          <p className="page-header__subtitle">{t('attendance.subtitle')}</p>
        </div>
        {canEdit && rows.length > 0 && (
          <div className="page-header__actions">
            <button className="btn btn--secondary" onClick={markAll}>
              <CheckCheck size={18} /> {t('attendance.markAll')}
            </button>
            <button className="btn btn--primary" onClick={() => void save()} disabled={!dirty || saving}>
              <Save size={18} /> {saving ? t('common.saving') : t('attendance.save')}
            </button>
          </div>
        )}
      </header>

      <div className="toolbar">
        <select className="select" value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label={t('attendance.course')}>
          {courses.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
        <select className="select" value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label={t('attendance.group')}>
          {course?.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <input className="input" type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} aria-label={t('attendance.date')} />
      </div>

      {rows.length > 0 && (
        <div className="attendance__summary">
          {counts.map((c) => (
            <Badge key={c.status} tone={STATUS_TONE[c.status]}>
              {t(`attendance.statuses.${c.status}`)}: {c.count}
            </Badge>
          ))}
        </div>
      )}

      <section className="card">
        {!courseId || !groupId ? (
          <EmptyState icon={ClipboardCheck} title={t('attendance.selectHint')} />
        ) : list.loading ? (
          <div className="card__body">
            <SkeletonRows rows={6} />
          </div>
        ) : list.error ? (
          <EmptyState tone="error" title={t('errors.loadFailed')} description={list.error} />
        ) : !rows.length ? (
          <EmptyState title={t('common.noData')} />
        ) : (
          <ul className="journal">
            {rows.map((r, i) => (
              <li key={r.studentId} className="journal__row">
                <span className="journal__index">{i + 1}</span>
                <div className="journal__student">
                  <strong>{r.fullName}</strong>
                  <span className="mono muted">{r.studentNumber}</span>
                </div>
                {canEdit ? (
                  <div className="journal__statuses" role="radiogroup" aria-label={r.fullName}>
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={r.status === s}
                        className={`journal__status journal__status--${s.toLowerCase()} ${r.status === s ? 'journal__status--active' : ''}`}
                        onClick={() => setStatus(r.studentId, s)}
                      >
                        {t(`attendance.statuses.${s}`)}
                      </button>
                    ))}
                  </div>
                ) : r.status ? (
                  <Badge tone={STATUS_TONE[r.status]}>{t(`attendance.statuses.${r.status}`)}</Badge>
                ) : (
                  <span className="muted">{t('attendance.notMarked')}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
