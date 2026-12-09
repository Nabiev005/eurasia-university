import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import './Gallery.css';

/** Жаңылыктын сүрөттөр галереясы: басканда чоң көрүнүш (← → баскычтары менен). */
export function Gallery({ images }: { images: string[] }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState<number | null>(null);
  const close = useCallback(() => setIndex(null), []);
  const move = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + images.length) % images.length)), [images.length]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, close, move]);

  if (!images.length) return null;

  return (
    <>
      <div className="gallery">
        {images.map((url, i) => (
          <button key={url} type="button" className="gallery__thumb" onClick={() => setIndex(i)} aria-label={t('gallery.open', { n: i + 1 })}>
            <img src={url} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {index !== null &&
        createPortal(
          <div className="lightbox" onMouseDown={(e) => e.target === e.currentTarget && close()} role="dialog" aria-modal="true">
            <img src={images[index]} alt="" className="lightbox__image" />
            <button type="button" className="lightbox__btn lightbox__close" onClick={close} aria-label={t('common.close')}>
              <X size={22} />
            </button>
            {images.length > 1 && (
              <>
                <button type="button" className="lightbox__btn lightbox__prev" onClick={() => move(-1)} aria-label={t('gallery.prev')}>
                  <ChevronLeft size={26} />
                </button>
                <button type="button" className="lightbox__btn lightbox__next" onClick={() => move(1)} aria-label={t('gallery.next')}>
                  <ChevronRight size={26} />
                </button>
                <span className="lightbox__counter">
                  {index + 1} / {images.length}
                </span>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
