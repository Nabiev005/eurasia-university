import { ImagePlus, Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage, uploadsApi } from '../../services/api';
import { compressImage, MAX_SOURCE_BYTES } from '../../utils/image';
import './GalleryUpload.css';

interface Props {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
}

/** Бир нече сүрөт (галерея): бир убакта бир нечесин тандаса болот. */
export function GalleryUpload({ value, onChange, max = 12 }: Props) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, Math.max(0, max - value.length));
    if (files.length > list.length) setError(t('upload.galleryLimit', { max }));
    let urls = [...value];
    setBusy(list.length);
    for (const file of list) {
      try {
        if (!file.type.startsWith('image/')) throw new Error(t('upload.notImage'));
        if (file.size > MAX_SOURCE_BYTES) throw new Error(t('upload.tooLarge'));
        const blob = await compressImage(file, 1600);
        const { url } = await uploadsApi.image(blob);
        urls = [...urls, url];
        onChange(urls);
      } catch (err) {
        setError(err instanceof Error && !('isAxiosError' in err) ? err.message : getErrorMessage(err));
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="gallery-upload">
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => void handleFiles(e.target.files)} />
      <div className="gallery-upload__grid">
        {value.map((url, i) => (
          <div key={url} className="gallery-upload__item">
            <img src={url} alt="" loading="lazy" />
            <button
              type="button"
              className="gallery-upload__remove"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              aria-label={t('upload.remove')}
            >
              <X size={14} />
            </button>
          </div>
        ))}
        {Array.from({ length: busy }, (_, i) => (
          <div key={`busy-${i}`} className="gallery-upload__item gallery-upload__item--busy">
            <Loader2 size={22} className="image-upload__spin" />
          </div>
        ))}
        {value.length + busy < max && (
          <button type="button" className="gallery-upload__add" onClick={() => inputRef.current?.click()} disabled={busy > 0}>
            <ImagePlus size={22} />
            <span>{t('upload.addPhotos')}</span>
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
