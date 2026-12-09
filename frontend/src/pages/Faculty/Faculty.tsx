import { ArrowLeft, BookOpen, Layers, Send, UserRound, Users } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, Skeleton } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { publicApi } from '../../services/api';
import './Faculty.css';

/** Ачык барак: факультет жөнүндө маалымат, группалар жана предметтер. */
export default function FacultyPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const { data: f, loading, error } = useApi(() => publicApi.faculty(id), [id]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);

  useEffect(() => {
    if (f) document.title = `${f.name} — ${t('common.universityName')}`;
  }, [f, t]);

  const bySemester = useMemo(() => {
    const m = new Map<number, NonNullable<typeof f>['courses']>();
    f?.courses.forEach((c) => m.set(c.semester, [...(m.get(c.semester) ?? []), c]));
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [f]);

  return (
    <div className="faculty-page">
      <section className="faculty-page__hero">
        <div className="public-container">
          <Link to={{ pathname: '/', hash: '#faculties' }} className="faculty-page__back">
            <ArrowLeft size={16} /> {t('faculty.back')}
          </Link>
          {loading ? (
            <Skeleton height={40} width="60%" />
          ) : f ? (
            <>
              <span className="faculty-page__code">{f.code}</span>
              <h1>{f.name}</h1>
              {f.deanName && (
                <p className="faculty-page__dean">
                  <UserRound size={16} /> {t('faculty.dean')}: <strong>{f.deanName}</strong>
                </p>
              )}
            </>
          ) : null}
        </div>
      </section>

      <div className="public-container faculty-page__body">
        {loading ? (
          <Skeleton height={200} />
        ) : error || !f ? (
          <div className="card">
            <EmptyState title={t('landing.notFound')} description={error ?? undefined} />
          </div>
        ) : (
          <>
            <div className="faculty-page__stats">
              <div>
                <Users size={20} />
                <strong>{f.students}</strong>
                <span>{t('faculty.students')}</span>
              </div>
              <div>
                <Layers size={20} />
                <strong>{f.groups.length}</strong>
                <span>{t('faculty.groups')}</span>
              </div>
              <div>
                <BookOpen size={20} />
                <strong>{f.courses.length}</strong>
                <span>{t('faculty.courses')}</span>
              </div>
            </div>

            {f.description && (
              <section className="card">
                <div className="card__body faculty-page__about">
                  <h2>{t('faculty.about')}</h2>
                  {f.description.split('\n').filter(Boolean).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            )}

            {bySemester.length > 0 && (
              <section className="card">
                <div className="card__body">
                  <h2 className="faculty-page__h2">{t('faculty.curriculum')}</h2>
                  <div className="faculty-page__semesters">
                    {bySemester.map(([sem, courses]) => (
                      <div key={sem} className="faculty-page__semester">
                        <h3>{t('faculty.semester', { n: sem })}</h3>
                        <ul>
                          {courses.map((c) => (
                            <li key={c.id}>
                              <span>{c.name}</span>
                              <span className="muted">{t('faculty.credits', { count: c.credits })}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {f.groups.length > 0 && (
              <section className="card">
                <div className="card__body">
                  <h2 className="faculty-page__h2">{t('faculty.groups')}</h2>
                  <div className="chips">
                    {f.groups.map((g) => (
                      <span key={g.id} className="chip">
                        {g.name} · {t('analytics.year', { year: g.year })}
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}

            <section className="faculty-page__cta">
              <div>
                <strong>{t('faculty.ctaTitle')}</strong>
                <p>{t('faculty.ctaText')}</p>
              </div>
              <Link to={`/admissions?faculty=${f.id}#apply`} className="btn btn--primary">
                <Send size={17} /> {t('admissions.applyNow')}
              </Link>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
