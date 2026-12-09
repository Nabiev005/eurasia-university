import { KeyRound, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { LANGUAGES } from '../../i18n';
import { NAVIGATION } from './navigation';
import './AppLayout.css';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { SecurityModal } from '../auth/SecurityModal';
import { NotificationBell } from '../notifications/NotificationBell';
import { Avatar } from '../ui/Avatar';
import { Logo } from '../ui/Logo';

export function AppLayout() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { can } = usePermissions();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  return (
    <div className={`app-shell ${menuOpen ? 'app-shell--menu-open' : ''}`}>
      <aside className="sidebar" aria-label={t('common.menu')}>
        <div className="sidebar__brand">
          <Link to="/" className="sidebar__home" title={t('landing.toSite')}>
            <Logo size={38} />
            <div className="sidebar__brand-text">
              <strong>{t('common.appName')}</strong>
              <span>{t('common.universityName')}</span>
            </div>
          </Link>
          <button type="button" className="btn btn--ghost btn--icon sidebar__close" onClick={() => setMenuOpen(false)} aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {NAVIGATION.map((section) => {
            const items = section.items.filter((item) => can(...item.permissions));
            if (!items.length) return null;
            return (
              <div key={section.titleKey} className="sidebar__section">
                <span className="sidebar__section-title">{t(section.titleKey)}</span>
                {items.map(({ to, labelKey, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end
                    className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{t(labelKey)}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__user">
            <Avatar firstName={user.firstName} lastName={user.lastName} avatarUrl={user.avatarUrl} />
            <div className="sidebar__user-info">
              <strong>
                {user.firstName} {user.lastName}
              </strong>
              <span>{t(`roles.${user.role}`)}</span>
            </div>
          </div>
          <div className="sidebar__user-actions">
            {user.login && (
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                onClick={() => setPasswordOpen(true)}
                title={t('auth.changePassword')}
                aria-label={t('auth.changePassword')}
              >
                <KeyRound size={18} />
              </button>
            )}
            <button
              type="button"
              className={`btn btn--ghost btn--icon ${user.totpEnabled ? 'sidebar__shield--on' : ''}`}
              onClick={() => setSecurityOpen(true)}
              title={t('security.title')}
              aria-label={t('security.title')}
            >
              <ShieldCheck size={18} />
            </button>
            <button type="button" className="btn btn--ghost btn--icon" onClick={logout} title={t('common.logout')} aria-label={t('common.logout')}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
        <SecurityModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
      </aside>

      <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-hidden />

      <div className="app-main">
        <header className="topbar no-print">
          <button type="button" className="btn btn--ghost btn--icon topbar__menu" onClick={() => setMenuOpen(true)} aria-label={t('common.menu')}>
            <Menu size={20} />
          </button>
          <div className="topbar__context">
            {user.group ? `${user.group.name} · ${user.group.faculty.name}` : user.faculty?.name ?? t('common.universityName')}
          </div>
          <div className="topbar__actions">
            <NotificationBell />
            <div className="lang-switch" role="group" aria-label={t('common.language')}>
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  className={`lang-switch__btn ${i18n.language === l.code ? 'lang-switch__btn--active' : ''}`}
                  onClick={() => void i18n.changeLanguage(l.code)}
                  title={l.label}
                >
                  {l.short}
                </button>
              ))}
            </div>
            <Avatar
              className="avatar avatar--sm topbar__avatar"
              firstName={user.firstName}
              lastName={user.lastName}
              avatarUrl={user.avatarUrl}
              title={`${user.firstName} ${user.lastName}`}
            />
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
