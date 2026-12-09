import { LayoutDashboard, LogIn, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { SITE } from '../../config/site';
import { useAuth } from '../../hooks/useAuth';
import { useReveal } from '../../hooks/useReveal';
import { LANGUAGES } from '../../i18n';
import './PublicLayout.css';
import { Logo } from '../ui/Logo';

const SECTIONS = ['news', 'events', 'faculties', 'services', 'contacts'] as const;

/** Ачык барактар (лендинг, жаңылыктар) үчүн шапка + футер. */
export function PublicLayout() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  useReveal(mainRef);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const nextLang = LANGUAGES.find((l) => l.code !== i18n.language) ?? LANGUAGES[0];
  const social = Object.entries(SITE.social).filter(([, url]) => url);

  const accountButton = user ? (
    <Link to="/dashboard" className="btn btn--primary">
      <LayoutDashboard size={17} /> {t('landing.cabinet')}
    </Link>
  ) : (
    <Link to="/login" className="btn btn--primary">
      <LogIn size={17} /> {t('landing.login')}
    </Link>
  );

  return (
    <div className="public">
      <header className={`public-header ${scrolled ? 'public-header--scrolled' : ''} ${menuOpen ? 'public-header--open' : ''}`}>
        <div className="public-header__inner">
          <Link to="/" className="public-brand">
            <Logo size={44} />
            <span className="public-brand__text">
              <strong>{t('common.appName')}</strong>
              <span>{t('common.universityName')}</span>
            </span>
          </Link>

          <nav className="public-nav" aria-label={t('common.menu')}>
            {SECTIONS.map((s) => (
              <Link key={s} to={{ pathname: '/', hash: `#${s}` }} className="public-nav__link">
                {t(`landing.nav.${s}`)}
              </Link>
            ))}
            <Link to="/admissions" className="public-nav__link public-nav__link--accent">
              {t('landing.nav.admissions')}
            </Link>
          </nav>

          <div className="public-header__actions">
            <button
              type="button"
              className="btn btn--ghost public-header__lang"
              onClick={() => void i18n.changeLanguage(nextLang.code)}
              title={nextLang.label}
            >
              {nextLang.short}
            </button>
            <span className="public-header__account">{accountButton}</span>
            <button
              type="button"
              className="btn btn--ghost btn--icon public-header__burger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? t('common.close') : t('landing.openMenu')}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="public-mobile-menu anim-fade-in">
            {SECTIONS.map((s) => (
              <Link key={s} to={{ pathname: '/', hash: `#${s}` }} className="public-mobile-menu__link">
                {t(`landing.nav.${s}`)}
              </Link>
            ))}
            <Link to="/admissions" className="public-mobile-menu__link">
              {t('landing.nav.admissions')}
            </Link>
            <div className="public-mobile-menu__account">{accountButton}</div>
          </div>
        )}
      </header>

      <main className="public-main" ref={mainRef}>
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="public-footer__inner">
          <div className="public-footer__brand">
            <Link to="/" className="public-brand public-brand--inverse">
              <Logo size={44} />
              <span className="public-brand__text">
                <strong>{t('common.appName')}</strong>
                <span>{t('common.universityName')}</span>
              </span>
            </Link>
            <p>{t('landing.heroText')}</p>
          </div>

          <div className="public-footer__col">
            <h3>{t('common.menu')}</h3>
            {SECTIONS.map((s) => (
              <Link key={s} to={{ pathname: '/', hash: `#${s}` }}>
                {t(`landing.nav.${s}`)}
              </Link>
            ))}
            <Link to="/admissions">{t('landing.nav.admissions')}</Link>
          </div>

          <div className="public-footer__col">
            <h3>{t('landing.contactsTitle')}</h3>
            {SITE.address && (
              <span className="public-footer__contact">
                <MapPin size={15} /> {SITE.address}
              </span>
            )}
            {SITE.phone && (
              <a className="public-footer__contact" href={`tel:${SITE.phone.replace(/[^\d+]/g, '')}`}>
                <Phone size={15} /> {SITE.phone}
              </a>
            )}
            {SITE.email && (
              <a className="public-footer__contact" href={`mailto:${SITE.email}`}>
                <Mail size={15} /> {SITE.email}
              </a>
            )}
            {social.length > 0 && (
              <div className="public-footer__social">
                {social.map(([name, url]) => (
                  <a key={name} href={url} target="_blank" rel="noreferrer">
                    {name[0].toUpperCase() + name.slice(1)}
                  </a>
                ))}
              </div>
            )}
            <Link to="/login">{t('landing.cabinet')}</Link>
          </div>
        </div>
        <div className="public-footer__bottom">{t('landing.footerRights', { year: new Date().getFullYear() })}</div>
      </footer>
    </div>
  );
}
