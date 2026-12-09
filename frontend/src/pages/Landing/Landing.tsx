import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Library,
  LineChart,
  LogIn,
  Mail,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { EventCard, formatTime, NewsCover, PublicNewsCardView } from '../../components/public/PublicCards';
import { EmptyState, Skeleton, SkeletonCards } from '../../components/ui';
import { SITE } from '../../config/site';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../i18n';
import { publicApi } from '../../services/api';
import type { PublicHome } from '../../services/types';
import './Landing.css';

const STAT_ITEMS: { key: keyof PublicHome['stats']; icon: LucideIcon }[] = [
  { key: 'students', icon: Users },
  { key: 'teachers', icon: GraduationCap },
  { key: 'faculties', icon: BookOpen },
  { key: 'courses', icon: LineChart },
  { key: 'books', icon: Library },
];

const SERVICES: { key: string; icon: LucideIcon }[] = [
  { key: 'schedule', icon: CalendarDays },
  { key: 'grades', icon: LineChart },
  { key: 'library', icon: Library },
  { key: 'requests', icon: QrCode },
];

export default function LandingPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const { data, loading, error, reload } = useApi(() => publicApi.home(), []);

  // /#news сыяктуу шилтемелер: маалымат жүктөлгөндөн кийин бөлүмгө жылдыруу.
  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    const el = document.getElementById(location.hash.slice(1));
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash, loading]);

  const nextEvent = data?.events[0];
  const [featuredNews, ...otherNews] = data?.news ?? [];
  const hasContacts = SITE.address || SITE.phone || SITE.email || SITE.workingHours;

  return (
    <div className="landing">
      {/* ---------- Hero ---------- */}
      <section className="landing-hero">
        <span className="landing-hero__orb landing-hero__orb--a" aria-hidden />
        <span className="landing-hero__orb landing-hero__orb--b" aria-hidden />
        <div className="public-container landing-hero__inner">
          <div className="landing-hero__content anim-stagger">
            <span className="landing-hero__eyebrow">
              <ShieldCheck size={15} /> {t('landing.heroEyebrow')}
            </span>
            <h1>{t('landing.heroTitle')}</h1>
            <p>{t('landing.heroText')}</p>
            <div className="landing-hero__actions">
              <Link to={user ? '/dashboard' : '/login'} className="btn landing-btn-light">
                {user ? <LayoutDashboard size={18} /> : <LogIn size={18} />}
                {user ? t('landing.cabinet') : t('landing.heroCta')}
              </Link>
              <a href="#news" className="btn landing-btn-outline">
                {t('landing.heroSecondary')}
              </a>
            </div>
          </div>

          <aside className="landing-hero__panel anim-slide-right" aria-label={t('landing.eventsTitle')}>
            <span className="landing-hero__panel-label">{t('landing.upcoming')}</span>
            {loading ? (
              <div className="landing-hero__panel-skeleton">
                <Skeleton height={22} width="80%" />
                <Skeleton height={16} width="60%" />
                <Skeleton height={16} width="70%" />
              </div>
            ) : nextEvent ? (
              <Link to={`/updates/${nextEvent.id}`} className="landing-hero__event">
                <strong>{nextEvent.title}</strong>
                {nextEvent.eventDate && (
                  <span>
                    <CalendarDays size={15} /> {formatDate(nextEvent.eventDate)}
                    <Clock size={15} /> {formatTime(nextEvent.eventDate)}
                  </span>
                )}
                {nextEvent.location && (
                  <span>
                    <MapPin size={15} /> {nextEvent.location}
                  </span>
                )}
                <em>
                  {t('news.readMore')} <ArrowRight size={15} />
                </em>
              </Link>
            ) : (
              <p className="landing-hero__panel-empty">{t('landing.eventsEmpty')}</p>
            )}
          </aside>
        </div>
      </section>

      {/* ---------- Сандар ---------- */}
      <div className="public-container">
        <div className="landing-stats anim-scale-in">
          {STAT_ITEMS.map(({ key, icon: Icon }) => (
            <div key={key} className="landing-stat">
              <span className="landing-stat__icon anim-float">
                <Icon size={20} />
              </span>
              <div>
                <strong>{loading ? '—' : (data?.stats[key] ?? 0).toLocaleString('ru-RU')}</strong>
                <span>{t(`landing.stats.${key}`)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && !data && (
        <div className="public-container landing-section">
          <div className="card">
            <EmptyState
              tone="error"
              title={t('errors.loadFailed')}
              description={error}
              action={
                <button className="btn btn--secondary" onClick={() => void reload()}>
                  {t('common.retry')}
                </button>
              }
            />
          </div>
        </div>
      )}

      {/* ---------- Иш-чаралар ---------- */}
      <section id="events" className="landing-section">
        <div className="public-container">
          <SectionHeader
            title={t('landing.eventsTitle')}
            subtitle={t('landing.eventsSubtitle')}
            link={{ to: '/updates?category=events', label: t('landing.allEvents') }}
          />
          {loading ? (
            <SkeletonCards count={2} height={130} />
          ) : data?.events.length ? (
            <div className="landing-events reveal-group">
              {data.events.map((e) => (
                <EventCard key={e.id} item={e} />
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState icon={CalendarDays} title={t('landing.eventsEmpty')} />
            </div>
          )}
        </div>
      </section>

      {/* ---------- Жаңылыктар ---------- */}
      <section id="news" className="landing-section landing-section--tinted">
        <div className="public-container">
          <SectionHeader
            title={t('landing.newsTitle')}
            subtitle={t('landing.newsSubtitle')}
            link={{ to: '/updates', label: t('landing.allNews') }}
          />
          {loading ? (
            <SkeletonCards count={3} height={320} />
          ) : featuredNews ? (
            <div className="landing-news reveal-group">
              <Link to={`/updates/${featuredNews.id}`} className="landing-news__featured">
                <NewsCover item={featuredNews} className="landing-news__featured-cover" />
                <div className="landing-news__featured-body">
                  <div className="landing-news__meta">
                    <span className="pub-tag">{t(`news.categories.${featuredNews.category}`)}</span>
                    <span>{formatDate(featuredNews.createdAt)}</span>
                  </div>
                  <h3>{featuredNews.title}</h3>
                  <p>{featuredNews.summary}</p>
                  <span className="pub-link">{t('news.readMore')} →</span>
                </div>
              </Link>
              {otherNews.map((n) => (
                <PublicNewsCardView key={n.id} item={n} />
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState title={t('landing.newsEmpty')} />
            </div>
          )}
        </div>
      </section>

      {/* ---------- Факультеттер ---------- */}
      <section id="faculties" className="landing-section">
        <div className="public-container">
          <SectionHeader title={t('landing.facultiesTitle')} subtitle={t('landing.facultiesSubtitle')} />
          {loading ? (
            <SkeletonCards count={3} height={180} />
          ) : !data?.faculties.length ? (
            <div className="card">
              <EmptyState icon={BookOpen} title={t('landing.facultiesEmpty')} />
            </div>
          ) : (
            <div className="landing-faculties reveal-group">
              {data?.faculties.map((f) => (
                <Link key={f.id} to={`/faculties/${f.id}`} className="landing-faculty">
                  <span className="landing-faculty__code">{f.code}</span>
                  <h3>{f.name}</h3>
                  {f.description && <p>{f.description}</p>}
                  <div className="landing-faculty__counts">
                    <span>{t('landing.groups', { count: f._count.groups })}</span>
                    <span>{t('landing.courses', { count: f._count.courses })}</span>
                    <ArrowRight size={15} className="landing-faculty__arrow" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- Кызматтар ---------- */}
      <section id="services" className="landing-section landing-section--tinted">
        <div className="public-container">
          <SectionHeader title={t('landing.servicesTitle')} subtitle={t('landing.servicesSubtitle')} />
          <div className="landing-services reveal-group">
            {SERVICES.map(({ key, icon: Icon }) => (
              <article key={key} className="landing-service">
                <span className="landing-service__icon">
                  <Icon size={22} />
                </span>
                <h3>{t(`landing.services.${key}.title`)}</h3>
                <p>{t(`landing.services.${key}.text`)}</p>
              </article>
            ))}
          </div>

          <div className="landing-verify reveal">
            <span className="landing-verify__icon">
              <QrCode size={28} />
            </span>
            <div>
              <h3>{t('landing.verifyTitle')}</h3>
              <p>{t('landing.verifyText')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Байланыш + CTA ---------- */}
      <section id="contacts" className="landing-section">
        <div className="public-container landing-contacts reveal-group">
          <div className="landing-cta">
            <h2>{t('landing.ctaTitle')}</h2>
            <p>{t('landing.ctaText')}</p>
            <Link to={user ? '/dashboard' : '/login'} className="btn landing-btn-light">
              {user ? <LayoutDashboard size={18} /> : <LogIn size={18} />}
              {user ? t('landing.cabinet') : t('landing.heroCta')}
            </Link>
          </div>

          <div className="landing-contact-card">
            <h2>{t('landing.contactsTitle')}</h2>
            <p className="landing-contact-card__lead">{t('landing.contactsText')}</p>
            {hasContacts ? (
              <ul>
                {SITE.address && <ContactRow icon={MapPin} label={t('landing.address')} value={SITE.address} />}
                {SITE.phone && (
                  <ContactRow icon={Phone} label={t('landing.phone')} value={SITE.phone} href={`tel:${SITE.phone.replace(/[^\d+]/g, '')}`} />
                )}
                {SITE.email && <ContactRow icon={Mail} label={t('landing.email')} value={SITE.email} href={`mailto:${SITE.email}`} />}
                {SITE.workingHours && <ContactRow icon={Clock} label={t('landing.workingHours')} value={SITE.workingHours} />}
              </ul>
            ) : (
              <p className="landing-contact-card__empty">{t('common.notSet')}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ title, subtitle, link }: { title: string; subtitle: string; link?: { to: string; label: string } }) {
  return (
    <header className="landing-section__header reveal">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {link && (
        <Link to={link.to} className="landing-section__link">
          {link.label} <ArrowRight size={16} />
        </Link>
      )}
    </header>
  );
}

function ContactRow({ icon: Icon, label, value, href }: { icon: LucideIcon; label: string; value: string; href?: string }) {
  return (
    <li>
      <span className="landing-contact-card__icon">
        <Icon size={18} />
      </span>
      <div>
        <span>{label}</span>
        {href ? <a href={href}>{value}</a> : <strong>{value}</strong>}
      </div>
    </li>
  );
}
