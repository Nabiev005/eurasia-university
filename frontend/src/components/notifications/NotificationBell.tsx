import { Bell, BookOpenCheck, CheckCheck, FileCheck2, FileX2, GraduationCap, Newspaper, UserPlus, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { formatDate } from '../../i18n';
import { notificationsApi } from '../../services/api';
import type { AppNotification, NotificationType } from '../../services/types';
import './NotificationBell.css';

const POLL_MS = 60_000;

const ICONS: Record<NotificationType, LucideIcon> = {
  GRADE: GraduationCap,
  REQUEST_APPROVED: FileCheck2,
  REQUEST_REJECTED: FileX2,
  REQUEST_NEW: BookOpenCheck,
  NEWS: Newspaper,
  APPLICATION: UserPlus,
  SYSTEM: Bell,
};

/** 🔔 Билдирүүлөр: ар мүнөт сайын текшерилет (барак ачык турганда гана). */
export function NotificationBell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setItems(res.items);
      setUnread(res.unread);
    } catch {
      /* тармак жок — кийинки жолу кайталайбыз */
    }
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_MS);
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  // Сыртты басканда же Esc'те жабылат
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const text = (n: AppNotification) => {
    const isRequest = n.type.startsWith('REQUEST');
    return {
      heading: t(`notifications.types.${n.type}`),
      title: isRequest ? t(`requests.types.${n.title}`, { defaultValue: n.title }) : n.title,
    };
  };

  const openItem = async (n: AppNotification) => {
    setOpen(false);
    if (!n.readAt) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)));
      setUnread((u) => Math.max(0, u - 1));
      void notificationsApi.read(n.id).catch(() => undefined);
    }
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    setItems((list) => list.map((x) => ({ ...x, readAt: x.readAt ?? new Date().toISOString() })));
    setUnread(0);
    await notificationsApi.readAll().catch(() => undefined);
  };

  return (
    <div className="notif" ref={rootRef}>
      <button
        type="button"
        className="btn btn--ghost btn--icon notif__button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? t('notifications.titleUnread', { count: unread }) : t('notifications.title')}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unread > 0 && <span className="notif__badge">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="notif__panel anim-fade-in" role="dialog" aria-label={t('notifications.title')}>
          <header className="notif__header">
            <strong>{t('notifications.title')}</strong>
            {unread > 0 && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => void readAll()}>
                <CheckCheck size={15} /> {t('notifications.readAll')}
              </button>
            )}
          </header>
          {items.length === 0 ? (
            <p className="notif__empty">{t('notifications.empty')}</p>
          ) : (
            <ul className="notif__list">
              {items.map((n) => {
                const Icon = ICONS[n.type] ?? Bell;
                const { heading, title } = text(n);
                return (
                  <li key={n.id}>
                    <button type="button" className={`notif__item ${n.readAt ? '' : 'notif__item--unread'}`} onClick={() => void openItem(n)}>
                      <span className={`notif__icon notif__icon--${n.type.toLowerCase()}`}>
                        <Icon size={17} />
                      </span>
                      <span className="notif__text">
                        <small>{heading}</small>
                        <strong>{title}</strong>
                        {n.body && <span>{n.type === 'REQUEST_NEW' || n.type === 'GRADE' || n.type === 'APPLICATION' ? n.body : n.body.slice(0, 120)}</span>}
                        <time>{formatDate(n.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
