import { ImagePlus, Loader2, Save, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Skeleton } from '../../components/ui';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage, requestsApi, uploadsApi } from '../../services/api';
import type { SignerProfile } from '../../services/types';
import { MAX_SOURCE_BYTES, prepareSignatureImage } from '../../utils/image';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (s: SignerProfile) => void;
}

/** Декандын (кол коюучунун) колу, мөөрү жана кызматы. Справка бекитилгенде ушулар коюлат. */
export function SignerModal({ open, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const [profile, setProfile] = useState<SignerProfile | null>(null);
  const [position, setPosition] = useState('');
  const [signatureUrl, setSignatureUrl] = useState('');
  const [stampUrl, setStampUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProfile(null);
    requestsApi
      .signer()
      .then((p) => {
        setProfile(p);
        setPosition(p.position ?? '');
        setSignatureUrl(p.signatureUrl ?? '');
        setStampUrl(p.stampUrl ?? '');
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [open, toast]);

  const save = async () => {
    setSaving(true);
    try {
      const saved = await requestsApi.updateSigner({
        position: position.trim() || null,
        signatureUrl: signatureUrl || null,
        stampUrl: stampUrl || null,
      });
      toast.success(t('requests.signer.saved'));
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      size="lg"
      title={t('requests.signer.title')}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button className="btn btn--primary" onClick={() => void save()} disabled={saving || !profile}>
            <Save size={16} /> {t('common.save')}
          </button>
        </>
      }
    >
      {!profile ? (
        <Skeleton height={240} radius="var(--radius-lg)" />
      ) : (
        <div className="form">
          <p className="muted">{t('requests.signer.hint')}</p>
          <label className="field">
            <span className="field__label">{t('requests.signer.position')}</span>
            <input
              className="input"
              value={position}
              maxLength={200}
              onChange={(e) => setPosition(e.target.value)}
              placeholder={t('requests.signer.positionPlaceholder')}
            />
            <span className="field__hint">
              {t('requests.signer.nameOnCertificate', { name: `${profile.firstName.charAt(0)}. ${profile.lastName}` })}
            </span>
          </label>
          <div className="signer__grid">
            <SignatureUpload label={t('requests.signer.signature')} hint={t('requests.signer.signatureHint')} value={signatureUrl} onChange={setSignatureUrl} />
            <SignatureUpload label={t('requests.signer.stamp')} hint={t('requests.signer.stampHint')} value={stampUrl} onChange={setStampUrl} />
          </div>
          {signatureUrl && (
            <div className="signer__preview">
              <span className="field__label">{t('requests.signer.preview')}</span>
              <div className="certificate__sign certificate__sign--preview">
                <span className="certificate__sign-position">{position.trim() || t('requests.certificate.defaultPosition')}</span>
                <span className="certificate__sign-mark">
                  {stampUrl && <img className="certificate__stamp" src={stampUrl} alt="" />}
                  <img className="certificate__signature-img" src={signatureUrl} alt="" />
                </span>
                <span className="certificate__sign-name">
                  {profile.firstName.charAt(0)}. {profile.lastName}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function SignatureUpload({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (url: string) => void }) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clean, setClean] = useState(true);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) return setError(t('upload.notImage'));
    if (file.size > MAX_SOURCE_BYTES) return setError(t('upload.tooLarge'));
    setBusy(true);
    try {
      let blob: Blob;
      try {
        blob = await prepareSignatureImage(file, 900, clean);
      } catch {
        throw new Error(t('upload.cannotRead'));
      }
      const { url } = await uploadsApi.image(blob);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error && !('isAxiosError' in err) ? err.message : getErrorMessage(err));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => void handleFile(e.target.files?.[0])} />
      <button type="button" className="signer__drop" onClick={() => inputRef.current?.click()} disabled={busy}>
        {busy ? (
          <Loader2 size={26} className="image-upload__spin" />
        ) : value ? (
          <img src={value} alt={label} />
        ) : (
          <>
            <ImagePlus size={26} />
            <strong>{t('upload.choose')}</strong>
          </>
        )}
      </button>
      <span className="field__hint">{hint}</span>
      <div className="signer__row">
        <label className="checkbox">
          <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} />
          {t('requests.signer.removeBackground')}
        </label>
        {value && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange('')}>
            <Trash2 size={14} /> {t('upload.remove')}
          </button>
        )}
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
