import { Check, FileCheck2, FileStack, FileText, Printer, QrCode, Send, Stamp, TriangleAlert, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, Modal, Skeleton, SkeletonRows, type BadgeTone } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../hooks/useToast';
import { formatDate } from '../../i18n';
import { getErrorMessage, requestsApi } from '../../services/api';
import type { CertificateRequest, RequestStatus, SignerProfile } from '../../services/types';
import { Certificate, requestTitle } from './Certificate';
import { SignerModal } from './SignerModal';
import { TemplatesModal } from './TemplatesModal';
import './Requests.css';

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
  const templates = useApi(() => requestsApi.templates(), []);
  const [templateId, setTemplateId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [sending, setSending] = useState(false);
  const [certificate, setCertificate] = useState<CertificateRequest | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!templateId) {
      toast.error(t('requests.pickTemplate'));
      return;
    }
    setSending(true);
    try {
      await requestsApi.create({ templateId, purpose: purpose.trim() || undefined });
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
              {templates.loading ? (
                <Skeleton height={160} radius="var(--radius-md)" />
              ) : !templates.data?.length ? (
                <p className="muted">{t('requests.noTemplates')}</p>
              ) : (
                templates.data.map((tp) => (
                  <label key={tp.id} className={`requests__type ${templateId === tp.id ? 'requests__type--active' : ''}`}>
                    <input type="radio" name="template" value={tp.id} checked={templateId === tp.id} onChange={() => setTemplateId(tp.id)} />
                    <FileText size={18} />
                    <span>{tp.title}</span>
                  </label>
                ))
              )}
            </fieldset>
            <label className="field">
              <span className="field__label">{t('requests.purpose')}</span>
              <textarea className="textarea" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder={t('requests.purposePlaceholder')} maxLength={300} />
            </label>
            <button type="submit" className="btn btn--primary btn--block" disabled={sending || !templateId}>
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
                      <strong>{requestTitle(r, t)}</strong>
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
          title={requestTitle(certificate, t)}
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

/* =================== Деканат / админ =================== */
function ManageRequests() {
  const { t } = useTranslation();
  const toast = useToast();
  const [status, setStatus] = useState<RequestStatus | ''>('PENDING');
  const { data, loading, error, reload } = useApi(() => requestsApi.list(status || undefined), [status]);
  const [reviewing, setReviewing] = useState<CertificateRequest | null>(null);
  const [viewing, setViewing] = useState<CertificateRequest | null>(null);
  const [comment, setComment] = useState('');
  const [heading, setHeading] = useState('');
  const [body, setBody] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signer, setSigner] = useState<SignerProfile | null>(null);
  const [signerOpen, setSignerOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  useEffect(() => {
    requestsApi
      .signer()
      .then(setSigner)
      .catch(() => setSigner(null));
  }, []);

  const signerReady = Boolean(signer?.signatureUrl && signer?.stampUrl);

  const openReview = async (r: CertificateRequest) => {
    setReviewing(r);
    setComment('');
    setHeading('');
    setBody('');
    setPreviewLoading(true);
    try {
      const pv = await requestsApi.preview(r.id);
      setHeading(pv.heading);
      setBody(pv.body);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPreviewLoading(false);
    }
  };

  const review = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!reviewing) return;
    setSaving(true);
    try {
      await requestsApi.review(reviewing.id, {
        status: decision,
        comment: comment.trim() || undefined,
        ...(decision === 'APPROVED' && body.trim() ? { heading: heading.trim() || undefined, body: body.trim() } : {}),
      });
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
        <div className="page-header__actions">
          <button className="btn btn--secondary" onClick={() => setTemplatesOpen(true)}>
            <FileStack size={16} /> {t('requests.templates.button')}
          </button>
          <button className="btn btn--secondary" onClick={() => setSignerOpen(true)}>
            <Stamp size={16} /> {t('requests.signer.button')}
          </button>
        </div>
      </header>

      {signer && !signerReady && (
        <div className="requests__warning" role="alert">
          <TriangleAlert size={18} />
          <span>{t('requests.signer.notReady')}</span>
          <button className="btn btn--primary btn--sm" onClick={() => setSignerOpen(true)}>
            {t('requests.signer.setup')}
          </button>
        </div>
      )}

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
                    <td>{requestTitle(r, t)}</td>
                    <td className="requests__purpose">{r.purpose ?? '—'}</td>
                    <td className="requests__date">{formatDate(r.createdAt, { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td>
                      <Badge tone={STATUS_TONE[r.status]}>{t(`requests.statuses.${r.status}`)}</Badge>
                    </td>
                    <td className="actions">
                      {r.status === 'PENDING' && (
                        <button className="btn btn--primary btn--sm" onClick={() => void openReview(r)}>
                          {t('requests.approve')} / {t('requests.reject')}
                        </button>
                      )}
                      {r.status === 'APPROVED' && r.verifyUrl && (
                        <button className="btn btn--secondary btn--sm" onClick={() => setViewing(r)}>
                          <QrCode size={14} /> {t('requests.showCertificate')}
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
        size="lg"
        title={reviewing ? requestTitle(reviewing, t) : ''}
        onClose={() => setReviewing(null)}
        footer={
          <>
            <button className="btn btn--danger" disabled={saving} onClick={() => void review('REJECTED')}>
              <X size={16} /> {t('requests.reject')}
            </button>
            <button className="btn btn--primary" disabled={saving || previewLoading || !signerReady} onClick={() => void review('APPROVED')}>
              <Check size={16} /> {t('requests.approveAndSign')}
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
            {reviewing.purpose && (
              <p className="muted">
                {t('requests.purpose')}: {reviewing.purpose}
              </p>
            )}
            {!signerReady && (
              <div className="requests__warning" role="alert">
                <TriangleAlert size={18} />
                <span>{t('requests.signer.notReady')}</span>
                <button type="button" className="btn btn--primary btn--sm" onClick={() => setSignerOpen(true)}>
                  {t('requests.signer.setup')}
                </button>
              </div>
            )}
            {previewLoading ? (
              <Skeleton height={200} radius="var(--radius-md)" />
            ) : (
              <>
                <label className="field">
                  <span className="field__label">{t('requests.templates.heading')}</span>
                  <input className="input" value={heading} maxLength={120} onChange={(e) => setHeading(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field__label">{t('requests.certificateText')}</span>
                  <textarea className="textarea requests__text" value={body} maxLength={5000} onChange={(e) => setBody(e.target.value)} />
                  <span className="field__hint">{t('requests.certificateTextHint')}</span>
                </label>
              </>
            )}
            <label className="field">
              <span className="field__label">{t('requests.comment')}</span>
              <textarea className="textarea" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('requests.commentPlaceholder')} />
            </label>
          </div>
        )}
      </Modal>

      {viewing && (
        <Modal
          open
          size="lg"
          title={requestTitle(viewing, t)}
          onClose={() => setViewing(null)}
          footer={
            <>
              <button className="btn btn--secondary" onClick={() => setViewing(null)}>
                {t('common.close')}
              </button>
              <button className="btn btn--primary" onClick={() => window.print()}>
                <Printer size={16} /> {t('common.print')}
              </button>
            </>
          }
        >
          <Certificate request={viewing} />
        </Modal>
      )}

      <SignerModal open={signerOpen} onClose={() => setSignerOpen(false)} onSaved={setSigner} />
      <TemplatesModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
    </div>
  );
}
