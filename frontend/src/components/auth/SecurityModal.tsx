import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { authApi, getErrorMessage } from '../../services/api';
import { Modal } from '../ui/Modal';
import './SecurityModal.css';

/**
 * Эки баскычтуу текшерүү (2FA): Google Authenticator же Microsoft Authenticator
 * колдонмосу аркылуу. Админдер үчүн өзгөчө сунушталат.
 */
export function SecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { user, refresh } = useAuth();
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setSetup(null);
    setCode('');
    setError(null);
    onClose();
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      setSetup(await authApi.setupTotp());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (user?.totpEnabled) {
        await authApi.disableTotp(code);
        toast.success(t('security.disabled'));
      } else {
        await authApi.enableTotp(code);
        toast.success(t('security.enabled'));
      }
      await refresh();
      close();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const codeInput = (
    <label className="field">
      <span className="field__label">{t('auth.mfaCode')}</span>
      <input
        className="input security__code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
        placeholder="123 456"
        autoFocus
      />
    </label>
  );
  const ready = code.replace(/\s/g, '').length === 6;

  return (
    <Modal open={open} title={t('security.title')} onClose={close}>
      <div className="security">
        <div className={`security__status ${user?.totpEnabled ? 'security__status--on' : ''}`}>
          {user?.totpEnabled ? <ShieldCheck size={22} /> : <ShieldOff size={22} />}
          <div>
            <strong>{user?.totpEnabled ? t('security.statusOn') : t('security.statusOff')}</strong>
            <span>{t('security.description')}</span>
          </div>
        </div>

        {user?.totpEnabled ? (
          <form className="form" onSubmit={submit}>
            <p className="muted">{t('security.disableHint')}</p>
            {codeInput}
            {error && <p className="field__error">{error}</p>}
            <button type="submit" className="btn btn--danger" disabled={busy || !ready}>
              <ShieldOff size={16} /> {t('security.disable')}
            </button>
          </form>
        ) : !setup ? (
          <>
            <ol className="security__steps">
              <li>{t('security.step1')}</li>
              <li>{t('security.step2')}</li>
              <li>{t('security.step3')}</li>
            </ol>
            {error && <p className="field__error">{error}</p>}
            <button type="button" className="btn btn--primary" onClick={() => void start()} disabled={busy}>
              <ShieldCheck size={16} /> {t('security.start')}
            </button>
          </>
        ) : (
          <form className="form" onSubmit={submit}>
            <p>{t('security.scan')}</p>
            <div className="security__qr">
              <QRCodeSVG value={setup.otpauthUrl} size={184} marginSize={2} />
            </div>
            <p className="muted">{t('security.manual')}</p>
            <code className="security__secret">{setup.secret.replace(/(.{4})/g, '$1 ').trim()}</code>
            {codeInput}
            {error && <p className="field__error">{error}</p>}
            <button type="submit" className="btn btn--primary" disabled={busy || !ready}>
              <ShieldCheck size={16} /> {t('security.confirm')}
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}
