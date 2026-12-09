import { ArrowLeft, BookOpenCheck, Eye, EyeOff, LineChart, Loader2, LogIn, QrCode, ShieldCheck } from 'lucide-react';
import { useCallback, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleSignIn } from '../../components/auth/GoogleSignIn';
import { Logo } from '../../components/ui/Logo';
import { useApi } from '../../hooks/useApi';
import { useAuth, type LoginOutcome } from '../../hooks/useAuth';
import { LANGUAGES } from '../../i18n';
import { getErrorMessage, publicApi } from '../../services/api';
import './Login.css';

export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const { login, loginWithGoogle, verifyMfa } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const config = useApi(() => publicApi.config(), []);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** 2FA күйүк болсо: сырсөздөн кийин колдонмодогу код суралат */
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState('');

  /** Кирүүнүн бардык жолу ушул жерден өтөт. */
  const run = useCallback(
    async (action: () => Promise<LoginOutcome | unknown>) => {
      setError(null);
      setSubmitting(true);
      try {
        const outcome = await action();
        if (outcome && typeof outcome === 'object' && 'mfaToken' in outcome) {
          setMfaToken((outcome as { mfaToken: string }).mfaToken);
          setCode('');
          return;
        }
        const from = (location.state as { from?: string } | null)?.from;
        navigate(from && from !== '/login' ? from : '/dashboard', { replace: true });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
    },
    [location.state, navigate],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void run(() => login(username.trim(), password));
  };
  const onMfaSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!mfaToken) return;
    void run(async () => {
      try {
        return await verifyMfa(mfaToken, code);
      } catch (err) {
        // Убакыт бүтсө — кайра логин-сырсөзгө кайтабыз
        if ((err as { response?: { data?: { error?: { code?: string } } } }).response?.data?.error?.code === 'MFA_EXPIRED') setMfaToken(null);
        throw err;
      }
    });
  };
  const onCredential = useCallback((credential: string) => void run(() => loginWithGoogle(credential)), [run, loginWithGoogle]);
  const onLoadError = useCallback(() => setError(t('auth.googleLoadFailed')), [t]);
  const clientId = config.data?.googleClientId;

  return (
    <div className="login">
      <section className="login__hero">
        <span className="login__orb login__orb--a" aria-hidden />
        <span className="login__orb login__orb--b" aria-hidden />
        <Link to="/" className="login__brand anim-fade-in" title={t('landing.backHome')}>
          <Logo size={48} />
          <span>{t('common.universityName')}</span>
        </Link>
        <div className="login__hero-content anim-stagger">
          <h1>{t('auth.heroTitle')}</h1>
          <p>{t('auth.heroText')}</p>
          <ul className="login__features anim-stagger">
            <li>
              <LineChart size={18} /> {t('auth.feature1')}
            </li>
            <li>
              <QrCode size={18} /> {t('auth.feature2')}
            </li>
            <li>
              <BookOpenCheck size={18} /> {t('auth.feature3')}
            </li>
          </ul>
        </div>
        <p className="login__copyright anim-fade-in">{t('auth.copyright', { year: new Date().getFullYear() })}</p>
      </section>

      <section className="login__panel">
        <Link to="/" className="btn btn--ghost login__home anim-fade-in">
          <ArrowLeft size={18} /> {t('landing.backHome')}
        </Link>
        <div className="login__lang anim-fade-in">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              className={`chip ${i18n.language === l.code ? 'chip--active' : ''}`}
              onClick={() => void i18n.changeLanguage(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="login__card anim-scale-in">
          <div className="login__mobile-brand">
            <Logo size={48} />
            <strong>{t('common.appName')}</strong>
          </div>

          {mfaToken ? (
            <>
              <div className="login__mfa-icon">
                <ShieldCheck size={28} />
              </div>
              <h2 className="login__title">{t('auth.mfaTitle')}</h2>
              <p className="login__subtitle">{t('auth.mfaSubtitle')}</p>
              <form className="form" onSubmit={onMfaSubmit} noValidate>
                <label className="field">
                  <span className="field__label">{t('auth.mfaCode')}</span>
                  <input
                    className="input login__code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={7}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
                    placeholder="123 456"
                  />
                </label>
                {error && (
                  <p className="login__error" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" className="btn btn--primary btn--block login__submit" disabled={submitting || code.replace(/\s/g, '').length !== 6}>
                  {submitting ? <Loader2 size={18} className="login__spinner" /> : <ShieldCheck size={18} />}
                  {submitting ? t('auth.loggingIn') : t('auth.mfaVerify')}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--block"
                  onClick={() => {
                    setMfaToken(null);
                    setError(null);
                  }}
                >
                  <ArrowLeft size={16} /> {t('auth.mfaBack')}
                </button>
              </form>
              <p className="login__help">{t('auth.mfaHelp')}</p>
            </>
          ) : (
          <>
          <h2 className="login__title">{t('auth.title')}</h2>
          <p className="login__subtitle">{t('auth.subtitle')}</p>

          <form className="form" onSubmit={onSubmit} noValidate>
            <label className="field">
              <span className="field__label">{t('auth.login')}</span>
              <input
                className="input"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('auth.loginPlaceholder')}
                required
              />
            </label>

            <label className="field">
              <span className="field__label">{t('auth.password')}</span>
              <span className="login__password">
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="login__toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && (
              <p className="login__error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--block login__submit" disabled={submitting || !username.trim() || !password}>
              {submitting ? <Loader2 size={18} className="login__spinner" /> : <LogIn size={18} />}
              {submitting ? t('auth.loggingIn') : t('auth.submit')}
            </button>
          </form>

          {clientId && (
            <>
              <div className="login__divider">
                <span>{t('auth.or')}</span>
              </div>
              <GoogleSignIn clientId={clientId} onCredential={onCredential} onLoadError={onLoadError} locale={i18n.language} />
            </>
          )}

          <p className="login__help">{t('auth.help')}</p>
          </>
          )}
        </div>
      </section>
    </div>
  );
}
