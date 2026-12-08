import { Check, FileCheck2, FileText, Printer, QrCode, Send, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, Logo, Modal, SkeletonRows, type BadgeTone } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { getErrorMessage, requestsApi } from '../../services/api';
import type { CertificateRequest, RequestStatus, RequestType } from '../../services/types';
import './Requests.css';

const TYPES: RequestType[] = ['STUDY_CERTIFICATE', 'MILITARY_CERTIFICATE', 'SCHOLARSHIP_CERTIFICATE', 'ACADEMIC_TRANSCRIPT'];
const STATUS_TONE: Record<RequestStatus, BadgeTone> = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' };

export default function RequestsPage() {
  const { can } = usePermissions();
  return can('requests:create') ? <StudentRequests /> : <ManageRequests />;
}

/* =================== Студент =================== */
function StudentRequests() {
  const { t } = useTranslation();
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => requestsApi.my(), []);
  const [type, setType] = useState<RequestType>('STUDY_CERTIFICATE');
  const [purpose, setPurpose] = useState('');
  const [sending, setSending] = useState(false);
  const [certificate, setCertificate] = useState<CertificateRequest | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await requestsApi.create({ type, purpose: purpose.trim() || undefined });
      toast.success(t('requests.submitted'));
      setPurpose('');
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page requests">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('requests.title')}</h1>
          <p className="page-header__subtitle">{t('requests.subtitle')}</p>
        </div>
      </header>

      <div className="requests__layout">
        <form className="card requests__form" onSubmit={submit}>
          <header className="card__header">
            <h2 className="card__title">{t('requests.newRequest')}</h2>
          </header>
          <div className="card__body form">
            <fieldset className="requests__types">
              <legend className="field__label">{t('requests.type')}</legend>
              {TYPES.map((tp) => (
                <label key={tp} className={`requests__type ${type === tp ? 'requests__type--active' : ''}`}>
                  <input type="radio" name="type" value={tp} checked={type === tp} onChange={() => setType(tp)} />
                  <FileText size={18} />
                  <span>{t(`requests.types.${tp}`)}</span>
                </label>
              ))}
            </fieldset>
            <label className="field">
              <span className="field__label">{t('requests.purpose')}</span>
              <textarea className="textarea" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder={t('requests.purposePlaceholder')} maxLength={300} />
            </label>
            <button type="submit" className="btn btn--primary btn--block" disabled={sending}>
              <Send size={16} /> {t('requests.submit')}
            </button>
          </div>
        </form>

        <section className="card">
          <header className="card__header">
            <h2 className="card__title">{t('requests.my')}</h2>
          </header>
          <div className="card__body">
            {loading ? (
              <SkeletonRows rows={3} />
            ) : error ? (
              <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
            ) : !data?.length ? (
              <EmptyState icon={FileCheck2} title={t('requests.empty')} />
            ) : (
              <ul className="requests__list">
                {data.map((r) => (
                  <li key={r.id} className="requests__item">
                    <div className="requests__item-main">
                      <strong>{t(`requests.types.${r.type}`)}</strong>
                      <span className="muted">
                        {formatDate(r.createdAt)}
                        {r.purpose && ` · ${r.purpose}`}
                      </span>
                      {r.comment && <span className="requests__comment">{r.comment}</span>}
                    </div>
                    <Badge tone={STATUS_TONE[r.status]}>{t(`requests.statuses.${r.status}`)}</Badge>
                    {r.status === 'APPROVED' && r.verifyUrl && (
                      <button className="btn btn--secondary btn--sm" onClick={() => setCertificate(r)}>
                        <QrCode size={14} /> {t('requests.showCertificate')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {certificate && (
        <Modal
          open
          size="lg"
          title={t(`requests.types.${certificate.type}`)}
          onClose={() => setCertificate(null)}
          footer={
            <>
              <button className="btn btn--secondary" onClick={() => setCertificate(null)}>
                {t('common.close')}
              </button>
              <button className="btn btn--primary" onClick={() => window.print()}>
                <Printer size={16} /> {t('common.print')}
              </button>
            </>
          }
        >
          <Certificate request={certificate} />
        </Modal>
      )}
    </div>
  );
}

function Certificate({ request }: { request: CertificateRequest }) {
  const { t } = useTranslation();
  const u = request.user;
  const name = u ? [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ') : '';
  return (
    <article className="certificate">
      <header className="certificate__header">
        <Logo size={64} className="certificate__logo" />
        <strong>{t('common.universityName')}</strong>
        <span>{u?.group?.faculty.name}</span>
      </header>
      <h2 className="certificate__heading">{t('requests.certificate.heading')}</h2>
      <p className="certificate__number">{t('requests.certificate.number', { number: request.id.slice(-8).toUpperCase() })}</p>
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
      <footer className="certificate__footer">
        <div>
          <p>{request.issuedAt && t('requests.certificate.issued', { date: formatDate(request.issuedAt) })}</p>
          <p className="certificate__signature">{t('requests.certificate.signature')}</p>
        </div>
        <div className="certificate__qr">
          <QRCodeSVG value={request.verifyUrl ?? ''} size={112} level="M" />
          <span>{t('requests.certificate.qrHint')}</span>
        </div>
      </footer>
    </article>
  );
}

/* =================== Деканат / админ =================== */
function ManageRequests() {
  const { t } = useTranslation();
  const toast = useToast();
  const [status, setStatus] = useState<RequestStatus | ''>('PENDING');
  const { data, loading, error, reload } = useApi(() => requestsApi.list(status || undefined), [status]);
  const [reviewing, setReviewing] = useState<CertificateRequest | null>(null);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const review = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!reviewing) return;
    setSaving(true);
    try {
      await requestsApi.review(reviewing.id, { status: decision, comment: comment.trim() || undefined });
      toast.success(decision === 'APPROVED' ? t('requests.approved') : t('requests.rejected'));
      setReviewing(null);
      setComment('');
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page requests">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('requests.title')}</h1>
          <p className="page-header__subtitle">{t('requests.manageSubtitle')}</p>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label={t('requests.filterStatus')}>
        {(['PENDING', 'APPROVED', 'REJECTED', ''] as const).map((s) => (
          <button key={s || 'all'} role="tab" aria-selected={status === s} className={`tabs__item ${status === s ? 'tabs__item--active' : ''}`} onClick={() => setStatus(s)}>
            {s ? t(`requests.statuses.${s}`) : t('common.all')}
          </button>
        ))}
      </div>

      <section className="card">
        {loading ? (
          <div className="card__body">
            <SkeletonRows rows={5} />
          </div>
        ) : error ? (
          <EmptyState tone="error" title={t('errors.loadFailed')} description={error} />
        ) : !data?.length ? (
          <EmptyState icon={FileCheck2} title={t('requests.empty')} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('requests.student')}</th>
                  <th>{t('requests.type')}</th>
                  <th>{t('requests.purpose')}</th>
                  <th>{t('requests.createdAt')}</th>
                  <th>{t('requests.status')}</th>
                  <th className="actions" />
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="requests__student">
                        <strong>
                          {r.user?.lastName} {r.user?.firstName}
                        </strong>
                        <span className="muted">
                          {r.user?.group?.name} · <span className="mono">{r.user?.studentId}</span>
                        </span>
                      </div>
                    </td>
                    <td>{t(`requests.types.${r.type}`)}</td>
                    <td className="requests__purpose">{r.purpose ?? '—'}</td>
                    <td className="requests__date">{formatDate(r.createdAt, { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <Badge tone={STATUS_TONE[r.status]}>{t(`requests.statuses.${r.status}`)}</Badge>
                    </td>
                    <td className="actions">
                      {r.status === 'PENDING' && (
                        <button className="btn btn--primary btn--sm" onClick={() => setReviewing(r)}>
                          {t('requests.approve')} / {t('requests.reject')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(reviewing)}
        size="sm"
        title={reviewing ? t(`requests.types.${reviewing.type}`) : ''}
        onClose={() => setReviewing(null)}
        footer={
          <>
            <button className="btn btn--danger" disabled={saving} onClick={() => void review('REJECTED')}>
              <X size={16} /> {t('requests.reject')}
            </button>
            <button className="btn btn--primary" disabled={saving} onClick={() => void review('APPROVED')}>
              <Check size={16} /> {t('requests.approve')}
            </button>
          </>
        }
      >
        {reviewing && (
          <div className="form">
            <p>
              <strong>
                {reviewing.user?.lastName} {reviewing.user?.firstName}
              </strong>{' '}
              <span className="muted">· {reviewing.user?.group?.name}</span>
            </p>
            {reviewing.purpose && <p className="muted">{reviewing.purpose}</p>}
            <label className="field">
              <span className="field__label">{t('requests.comment')}</span>
              <textarea className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('requests.commentPlaceholder')} />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
