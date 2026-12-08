import { CalendarX2, MapPin, Plus, Trash2, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, Modal, SkeletonCards } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { coursesApi, getErrorMessage, groupsApi, scheduleApi, usersApi, type SchedulePayload } from '../../services/api';
import type { LessonType, ScheduleEntry } from '../../services/types';
import './Schedule.css';

const DAYS = [1, 2, 3, 4, 5, 6];
const todayDow = ((new Date().getDay() + 6) % 7) + 1;
const TYPE_TONE: Record<LessonType, 'primary' | 'success' | 'warning'> = { LECTURE: 'primary', PRACTICE: 'success', LAB: 'warning' };

const emptyForm = (groupId: string): SchedulePayload => ({
  groupId,
  courseId: '',
  teacherId: '',
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '09:20',
  room: '',
  type: 'LECTURE',
});

export default function SchedulePage() {
  const { t } = useTranslation();
  const toast = useToast();
  const { can, role } = usePermissions();
  const canManage = can('schedule:manage');
  const isStaffViewer = role !== 'STUDENT';

  const groups = useApi(() => groupsApi.list(), [], isStaffViewer && can('groups:read'));
  const [groupId, setGroupId] = useState('');
  const effectiveGroup = role === 'TEACHER' ? groupId : groupId || groups.data?.[0]?.id || '';

  const schedule = useApi(
    () => scheduleApi.list(effectiveGroup ? { groupId: effectiveGroup } : undefined),
    [effectiveGroup],
    role === 'STUDENT' || role === 'TEACHER' || Boolean(effectiveGroup),
  );

  const byDay = useMemo(() => {
    const map = new Map<number, ScheduleEntry[]>();
    DAYS.forEach((d) => map.set(d, []));
    schedule.data?.forEach((e) => map.get(e.dayOfWeek)?.push(e));
    return map;
  }, [schedule.data]);

  /* ---------- Сабак кошуу ---------- */
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<SchedulePayload>(emptyForm(''));
  const [saving, setSaving] = useState(false);
  const courses = useApi(() => coursesApi.list(), [], canManage && modalOpen);
  const teachers = useApi(() => usersApi.list({ role: 'TEACHER', pageSize: 100 }), [], canManage && modalOpen);

  useEffect(() => {
    if (modalOpen) setForm(emptyForm(effectiveGroup));
  }, [modalOpen, effectiveGroup]);

  const set = <K extends keyof SchedulePayload>(key: K, value: SchedulePayload[K]) => setForm((f) => ({ ...f, [key]: value }));

  const onCourseChange = (courseId: string) => {
    const course = courses.data?.find((c) => c.id === courseId);
    setForm((f) => ({ ...f, courseId, teacherId: course?.teacherId ?? f.teacherId }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await scheduleApi.create({ ...form, dayOfWeek: Number(form.dayOfWeek), teacherId: form.teacherId || null });
      toast.success(t('common.saved'));
      setModalOpen(false);
      void schedule.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    try {
      await scheduleApi.remove(id);
      toast.success(t('common.deleted'));
      void schedule.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="page schedule">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('schedule.title')}</h1>
          <p className="page-header__subtitle">{t('schedule.subtitle')}</p>
        </div>
        <div className="page-header__actions">
          {isStaffViewer && groups.data && (
            <select className="select" value={role === 'TEACHER' ? groupId : effectiveGroup} onChange={(e) => setGroupId(e.target.value)} aria-label={t('schedule.group')}>
              {role === 'TEACHER' && <option value="">{t('schedule.teacherView')}</option>}
              {groups.data.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}
          {canManage && (
            <button className="btn btn--primary" onClick={() => setModalOpen(true)} disabled={!effectiveGroup}>
              <Plus size={18} /> {t('schedule.addLesson')}
            </button>
          )}
        </div>
      </header>

      {schedule.loading && !schedule.data ? (
        <SkeletonCards count={6} height={220} />
      ) : schedule.error ? (
        <div className="card">
          <EmptyState tone="error" title={t('errors.loadFailed')} description={schedule.error} />
        </div>
      ) : !schedule.data?.length ? (
        <div className="card">
          <EmptyState icon={CalendarX2} title={t('schedule.empty')} />
        </div>
      ) : (
        <div className="schedule__week">
          {DAYS.map((day) => {
            const lessons = byDay.get(day) ?? [];
            const isToday = day === todayDow;
            return (
              <section key={day} className={`schedule__day ${isToday ? 'schedule__day--today' : ''}`}>
                <header className="schedule__day-header">
                  <h2>{t(`days.${day}`)}</h2>
                  {isToday && <Badge tone="primary">{t('schedule.today')}</Badge>}
                </header>
                {lessons.length ? (
                  <ul className="schedule__lessons">
                    {lessons.map((l) => (
                      <li key={l.id} className={`schedule__lesson schedule__lesson--${l.type.toLowerCase()}`}>
                        <div className="schedule__lesson-top">
                          <span className="schedule__time">
                            {l.startTime} – {l.endTime}
                          </span>
                          <Badge tone={TYPE_TONE[l.type]}>{t(`lessonType.${l.type}`)}</Badge>
                        </div>
                        <strong className="schedule__course">{l.course.name}</strong>
                        <div className="schedule__meta">
                          <span>
                            <MapPin size={13} /> {l.room}
                          </span>
                          {role === 'STUDENT' || effectiveGroup ? (
                            l.teacher && (
                              <span>
                                <UserRound size={13} /> {l.teacher.lastName} {l.teacher.firstName[0]}.
                              </span>
                            )
                          ) : (
                            <span>{l.group.name}</span>
                          )}
                        </div>
                        {canManage && (
                          <button className="schedule__delete" onClick={() => void remove(l.id)} aria-label={t('common.delete')}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="schedule__free">{t('schedule.noLessons')}</p>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={t('schedule.addLesson')}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn--secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn--primary" form="schedule-form" type="submit" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </>
        }
      >
        <form id="schedule-form" className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field__label">{t('schedule.group')}</span>
            <select className="select" value={form.groupId} onChange={(e) => set('groupId', e.target.value)} required>
              {groups.data?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.course')}</span>
            <select className="select" value={form.courseId} onChange={(e) => onCourseChange(e.target.value)} required>
              <option value="">{t('common.select')}</option>
              {courses.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.teacher')}</span>
            <select className="select" value={form.teacherId ?? ''} onChange={(e) => set('teacherId', e.target.value)}>
              <option value="">{t('common.notSet')}</option>
              {teachers.data?.items.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.lastName} {u.firstName}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.day')}</span>
            <select className="select" value={form.dayOfWeek} onChange={(e) => set('dayOfWeek', Number(e.target.value))}>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {t(`days.${d}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.start')}</span>
            <input className="input" type="time" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} required />
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.end')}</span>
            <input className="input" type="time" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} required />
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.room')}</span>
            <input className="input" value={form.room} onChange={(e) => set('room', e.target.value)} required maxLength={40} />
          </label>
          <label className="field">
            <span className="field__label">{t('schedule.type')}</span>
            <select className="select" value={form.type} onChange={(e) => set('type', e.target.value)}>
              {(['LECTURE', 'PRACTICE', 'LAB'] as const).map((tp) => (
                <option key={tp} value={tp}>
                  {t(`lessonType.${tp}`)}
                </option>
              ))}
            </select>
          </label>
        </form>
      </Modal>
    </div>
  );
}
