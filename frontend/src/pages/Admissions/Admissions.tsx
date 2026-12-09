import { CheckCircle2, ClipboardList, FileText, GraduationCap, Loader2, Phone, Send, UserCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { SITE } from '../../config/site';
import { useApi } from '../../hooks/useApi';
import { getErrorMessage, publicApi } from '../../services/api';
import './Admissions.css';

const STEPS = [
  { key: 'apply', icon: Send },
  { key: 'documents', icon: FileText },
  { key: 'exam', icon: ClipboardList },
  { key: 'enroll', icon: UserCheck },
] as const;

const DOCUMENTS = ['passport', 'certificate', 'ort', 'photos', 'medical'] as const;

const empty = { fullName: '', phone: '', email: '', facultyId: '', program: '', message: '', website: '' };

/** Ачык барак: абитуриенттерге маалымат жана онлайн арыз. */
export default function AdmissionsPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const faculties = useApi(() => publicApi.faculties(), []);
  const [form, setForm] = useState({ ...empty, facultyId: params.get('faculty') ?? '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await publicApi.apply({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        facultyId: form.facultyId || undefined,
        program: form.program.trim() || undefined,
        message: form.message.trim() || undefined,
        website: form.website || undefined,
      });
      setSent(true);
      setForm(empty);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="admissions">
      <section className="admissions__hero">
        <div className="public-container">
          <span className="admissions__eyebrow">
            <GraduationCap size={16} /> {t('admissions.eyebrow', { year: new Date().getFullYear() })}
          </span>
          <h1>{t('admissions.title')}</h1>
          <p>{t('admissions.subtitle')}</p>
          <a href="#apply" className="btn btn--primary admissions__cta">
            <Send size={17} /> {t('admissions.applyNow')}
          </a>
        </div>
      </section>

      <div className="public-container admissions__body">
        <section>
          <h2 className="admissions__h2">{t('admissions.stepsTitle')}</h2>
          <ol className="admissions__steps">
            {STEPS.map(({ key, icon: Icon }, i) => (
              <li key={key} className="admissions__step">
                <span className="admissions__step-num">{i + 1}</span>
                <Icon size={22} className="admissions__step-icon" />
                <strong>{t(`admissions.steps.${key}.title`)}</strong>
                <p>{t(`admissions.steps.${key}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="admissions__grid">
          <section className="card admissions__docs">
            <div className="card__body">
              <h2 className="admissions__h2">{t('admissions.documentsTitle')}</h2>
              <ul>
                {DOCUMENTS.map((d) => (
                  <li key={d}>
                    <CheckCircle2 size={17} /> {t(`admissions.documents.${d}`)}
                  </li>
                ))}
              </ul>
              <p className="muted">{t('admissions.documentsNote')}</p>
              {SITE.phone && (
                <a className="admissions__phone" href={`tel:${SITE.phone.replace(/[^\d+]/g, '')}`}>
                  <Phone size={16} /> {SITE.phone}
                </a>
              )}
            </div>

            {!!faculties.data?.length && (
              <div className="card__body admissions__faculties">
                <h3>{t('admissions.facultiesTitle')}</h3>
                {faculties.data.map((f) => (
                  <Link key={f.id} to={`/faculties/${f.id}`}>
                    <span className="admissions__code">{f.code}</span> {f.name}
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section id="apply" className="card admissions__form-card">
            <div className="card__body">
              <h2 className="admissions__h2">{t('admissions.formTitle')}</h2>
              {sent ? (
                <div className="admissions__sent anim-scale-in">
                  <CheckCircle2 size={40} />
                  <strong>{t('admissions.sentTitle')}</strong>
                  <p>{t('admissions.sentText')}</p>
                  <button className="btn btn--secondary" onClick={() => setSent(false)}>
                    {t('admissions.sendAnother')}
                  </button>
                </div>
              ) : (
                <form className="form" onSubmit={submit}>
                  <p className="muted">{t('admissions.formHint')}</p>
                  <label className="field">
                    <span className="field__label">{t('admissions.fullName')} *</span>
                    <input className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} required minLength={3} maxLength={150} autoComplete="name" />
                  </label>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">{t('admissions.phone')} *</span>
                      <input
                        className="input"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => set('phone', e.target.value)}
                        required
                        pattern="[+0-9\s()\-]{6,30}"
                        placeholder="+996 ___ ___ ___"
                        autoComplete="tel"
                      />
                    </label>
                    <label className="field">
                      <span className="field__label">Email</span>
                      <input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
                    </label>
                  </div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">{t('admissions.faculty')}</span>
                      <select className="select" value={form.facultyId} onChange={(e) => set('facultyId', e.target.value)}>
                        <option value="">{t('admissions.notDecided')}</option>
                        {faculties.data?.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="field__label">{t('admissions.program')}</span>
                      <input className="input" value={form.program} onChange={(e) => set('program', e.target.value)} maxLength={150} />
                    </label>
                  </div>
                  <label className="field">
                    <span className="field__label">{t('admissions.message')}</span>
                    <textarea className="textarea" value={form.message} onChange={(e) => set('message', e.target.value)} maxLength={2000} rows={4} />
                  </label>
                  {/* Ботторго тузак: адамдар бул талааны көрбөйт */}
                  <input
                    className="admissions__hp"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden
                    value={form.website}
                    onChange={(e) => set('website', e.target.value)}
                    name="website"
                  />
                  {error && (
                    <p className="field__error" role="alert">
                      {error}
                    </p>
                  )}
                  <button type="submit" className="btn btn--primary" disabled={sending}>
                    {sending ? <Loader2 size={17} className="login__spinner" /> : <Send size={17} />}
                    {sending ? t('admissions.sending') : t('admissions.send')}
                  </button>
                  <p className="admissions__privacy">{t('admissions.privacy')}</p>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
