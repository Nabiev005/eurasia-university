import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../hooks/useToast';
import { authApi, getErrorMessage } from '../../services/api';
import { Modal } from '../ui/Modal';

/** Колдонуучу админ берген сырсөздү өзүнүкүнө алмаштырат. */
export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const close = () => {
    setCurrent('');
    setNext('');
    setRepeat('');
    setError(null);
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return setError(t('auth.passwordTooShort'));
    if (next !== repeat) return setError(t('auth.passwordMismatch'));
    setSaving(true);
    setError(null);
    try {
      await authApi.changePassword(current, next);
      toast.success(t('auth.passwordChanged'));
      close();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      size="sm"
      title={t('auth.changePassword')}
      onClose={close}
      footer={
        <>
          <button className="btn btn--secondary" onClick={close}>
            {t('common.cancel')}
          </button>
          <button className="btn btn--primary" type="submit" form="change-password-form" disabled={saving || !current || !next || !repeat}>
            {saving ? t('common.saving') : t('common.save')}
          </button>
        </>
      }
    >
      <form id="change-password-form" className="form" onSubmit={submit}>
        <label className="field">
          <span className="field__label">{t('auth.currentPassword')}</span>
          <input className="input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </label>
        <label className="field">
          <span className="field__label">{t('auth.newPassword')}</span>
          <input className="input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} required />
          <span className="field__hint">{t('auth.passwordRule')}</span>
        </label>
        <label className="field">
          <span className="field__label">{t('auth.repeatPassword')}</span>
          <input className="input" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
        </label>
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
