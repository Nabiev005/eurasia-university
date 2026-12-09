import { QRCodeSVG } from 'qrcode.react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Logo } from '../../components/ui';
import { formatDate } from '../../i18n';
import type { CertificateRequest } from '../../services/types';

/** Справканын аталышы: жаңыларында шаблондун аталышы, эскилеринде түрүнүн котормосу. */
export function requestTitle(r: Pick<CertificateRequest, 'title' | 'type'>, t: TFunction) {
  if (r.title) return r.title;
  return r.type ? t(`requests.types.${r.type}`) : '—';
}

/** Абзацтар бош сап менен бөлүнөт; абзацтын ичиндеги жаңы сап сакталат (white-space: pre-line). */
export function CertificateText({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="certificate__body">
            {p}
          </p>
        ))}
    </>
  );
}

export function Certificate({ request }: { request: CertificateRequest }) {
  const { t } = useTranslation();
  const u = request.user;
  const name = u ? [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ') : '';
  const signed = Boolean(request.body);

  return (
    <article className="certificate">
      <header className="certificate__header">
        <Logo size={64} className="certificate__logo" />
        <strong>{t('common.universityName')}</strong>
        <span>{u?.group?.faculty.name}</span>
      </header>
      <h2 className="certificate__heading">{request.heading || t('requests.certificate.heading')}</h2>
      <p className="certificate__number">{t('requests.certificate.number', { number: request.id.slice(-8).toUpperCase() })}</p>

      {signed ? (
        <CertificateText text={request.body ?? ''} />
      ) : (
        // Шаблондор киргенге чейин берилген справкалар
        <>
          <p className="certificate__body">
            {t('requests.certificate.body', {
              name,
              faculty: u?.group?.faculty.name ?? '',
              year: u?.group?.year ?? '',
              group: u?.group?.name ?? '',
            })}
          </p>
          {u?.studentId && <p>{t('requests.certificate.studentId', { id: u.studentId })}</p>}
          {request.purpose && <p>{t('requests.certificate.purpose', { purpose: request.purpose })}</p>}
        </>
      )}

      <footer className="certificate__footer">
        <div className="certificate__sign-block">
          {signed && request.signatureUrl ? (
            <div className="certificate__sign">
              <span className="certificate__sign-position">{request.signerPosition || t('requests.certificate.defaultPosition')}</span>
              <span className="certificate__sign-mark">
                {request.stampUrl && <img className="certificate__stamp" src={request.stampUrl} alt={t('requests.signer.stamp')} />}
                <img className="certificate__signature-img" src={request.signatureUrl} alt={t('requests.signer.signature')} />
              </span>
              <span className="certificate__sign-name">{request.signerName}</span>
            </div>
          ) : (
            <p className="certificate__signature">{t('requests.certificate.signature')}</p>
          )}
          <p className="certificate__issued">{request.issuedAt && t('requests.certificate.issued', { date: formatDate(request.issuedAt) })}</p>
        </div>
        <div className="certificate__qr">
          <QRCodeSVG value={request.verifyUrl ?? ''} size={112} level="M" />
          <span>{t('requests.certificate.qrHint')}</span>
        </div>
      </footer>
    </article>
  );
}
