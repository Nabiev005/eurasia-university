import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Skeleton } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { formatDate, LANGUAGES } from '../../i18n';
import { requestsApi } from '../../services/api';
import './Verify.css';
import { Logo } from '../../components/ui/Logo';

/** Ачык барак: справкадагы QR-кодду сканерлегенде ачылат (кирүү талап кылынбайт). */
export default function VerifyPage() {
  const { t, i18n } = useTranslation();
  const { code = '' } = useParams();
  const { data, loading, error } = useApi(() => requestsApi.verify(code), [code]);

  return (
    <div className="verify">
      <header className="verify__top">
        <span className="verify__brand">
          <Logo size={36} />
          {t('common.universityName')}
        </span>
        <div className="chips">
          {LANGUAGES.map((l) => (
            <button key={l.code} className={`chip ${i18n.language === l.code ? 'chip--active' : ''}`} onClick={() => void i18n.changeLanguage(l.code)}>
              {l.short}
            </button>
          ))}
        </div>
      </header>

      <main className="verify__card">
        <h1 className="verify__title">{t('verify.title')}</h1>

        {loading ? (
          <div className="verify__loading" role="status">
            <Skeleton height={64} radius="var(--radius-lg)" />
            <Skeleton height={180} radius="var(--radius-lg)" />
          </div>
        ) : error || !data?.valid ? (
          <div className="verify__status verify__status--invalid">
            <ShieldAlert size={40} />
            <div>
              <strong>{t('verify.invalid')}</strong>
              <p>{t('verify.invalidHint')}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="verify__status verify__status--valid">
              <ShieldCheck size={40} />
              <div>
                <strong>{t('verify.valid')}</strong>
                <p className="mono">№ {data.id.slice(-8).toUpperCase()}</p>
              </div>
            </div>
            <dl className="verify__details">
              <dt>{t('verify.student')}</dt>
              <dd>{data.student.fullName}</dd>
              {data.student.studentId && (
                <>
                  <dt>{t('verify.studentId')}</dt>
                  <dd className="mono">{data.student.studentId}</dd>
                </>
              )}
              <dt>{t('verify.group')}</dt>
              <dd>
                {data.student.group ?? '—'}
                {data.student.year ? ` · ${data.student.year}-${i18n.language === 'ru' ? 'й курс' : 'курс'}` : ''}
              </dd>
              <dt>{t('verify.faculty')}</dt>
              <dd>{data.student.faculty ?? '—'}</dd>
              <dt>{t('verify.type')}</dt>
              <dd>{data.title ?? (data.type ? t(`requests.types.${data.type}`) : '—')}</dd>
              <dt>{t('verify.issuedAt')}</dt>
              <dd>{formatDate(data.issuedAt)}</dd>
              {data.signerName && (
                <>
                  <dt>{t('verify.signedBy')}</dt>
                  <dd>
                    {data.signerName}
                    {data.signerPosition ? ` · ${data.signerPosition}` : ''}
                  </dd>
                </>
              )}
            </dl>
          </>
        )}

        <Link to="/" className="btn btn--secondary btn--block">
          {t('verify.backToPortal')}
        </Link>
      </main>
    </div>
  );
}
