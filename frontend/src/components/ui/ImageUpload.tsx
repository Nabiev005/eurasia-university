import { ImagePlus, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage, uploadsApi } from '../../services/api';
import { compressImage as compress, MAX_SOURCE_BYTES } from '../../utils/image';
import './ImageUpload.css';

interface Props {
  value: string;
  onChange: (url: string) => void;
  /** Сүрөттүн эң чоң тарабы (px) */
  maxSide?: number;
  /** Алдын ала көрүүнүн формасы */
  aspect?: string;
}

export function ImageUpload({ value, onChange, maxSide = 1600, aspect = '16 / 9' }: Props) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) return setError(t('upload.notImage'));
    if (file.size > MAX_SOURCE_BYTES) return setError(t('upload.tooLarge'));
    setBusy(true);
    try {
      let blob: Blob;
      try {
        blob = await compress(file, maxSide);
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

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  };

  const pick = () => inputRef.current?.click();

  return (
    <div className="image-upload">
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => void handleFile(e.target.files?.[0])} />

      {value ? (
        <div className="image-upload__preview" style={{ aspectRatio: aspect }}>
          <img src={value} alt="" />
          {busy && (
            <div className="image-upload__overlay">
              <Loader2 size={28} className="image-upload__spin" />
            </div>
          )}
          <div className="image-upload__actions">
            <button type="button" className="btn btn--secondary btn--sm" onClick={pick} disabled={busy}>
              <RefreshCw size={15} /> {t('upload.replace')}
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onChange('')} disabled={busy}>
              <Trash2 size={15} /> {t('upload.remove')}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className={`image-upload__drop ${dragging ? 'image-upload__drop--active' : ''}`}
          style={{ aspectRatio: aspect }}
          onClick={pick}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          disabled={busy}
        >
          {busy ? <Loader2 size={28} className="image-upload__spin" /> : <ImagePlus size={28} />}
          <strong>{busy ? t('upload.uploading') : t('upload.choose')}</strong>
          <span>{t('upload.hint')}</span>
        </button>
      )}

      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
