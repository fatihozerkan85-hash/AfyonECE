import { useEffect, useRef } from 'react';
import { useLang } from '../i18n/LanguageContext';

export type LbItem = { src: string; srcM: string; cap: string };

type Props = {
  open: boolean;
  items: LbItem[];
  index: number;
  onClose: () => void;
  onIndex: (i: number) => void;
  stopScroll?: () => void;
  startScroll?: () => void;
};

export function Lightbox({
  open,
  items,
  index,
  onClose,
  onIndex,
  stopScroll,
  startScroll,
}: Props) {
  const { t } = useLang();
  const imgRef = useRef<HTMLImageElement>(null);
  const tx = useRef<number | null>(null);

  useEffect(() => {
    if (!open || !items[index]) return;
    const it = items[index];
    const img = imgRef.current;
    if (!img) return;
    img.style.opacity = '0';
    const src = window.innerWidth <= 820 ? it.srcM : it.src;
    const pre = new Image();
    pre.onload = () => {
      img.src = src;
      img.alt = it.cap;
      img.style.opacity = '1';
    };
    pre.src = src;
    const nx = items[(index + 1) % items.length];
    if (nx) new Image().src = window.innerWidth <= 820 ? nx.srcM : nx.src;
  }, [open, index, items]);

  useEffect(() => {
    if (open) stopScroll?.();
    else startScroll?.();
  }, [open, stopScroll, startScroll]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, index, items.length, onClose, onIndex]);

  if (!items.length) return null;
  const it = items[index];

  return (
    <div
      className={`lb${open ? ' is-open' : ''}`}
      id="lb"
      aria-hidden={!open}
      role="dialog"
      aria-label={t('aria.gallery')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        tx.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (tx.current == null) return;
        const dx = e.changedTouches[0].clientX - tx.current;
        if (Math.abs(dx) > 45) onIndex((index + (dx < 0 ? 1 : -1) + items.length) % items.length);
        tx.current = null;
      }}
    >
      <button className="lb__close" aria-label={t('aria.close')} onClick={onClose} type="button">
        ×
      </button>
      <button
        className="lb__nav lb__prev"
        aria-label={t('aria.prev')}
        onClick={() => onIndex((index - 1 + items.length) % items.length)}
        type="button"
      >
        ‹
      </button>
      <figure className="lb__fig">
        <img ref={imgRef} alt={it?.cap || ''} />
        <figcaption>
          <span className="lb__cap">{it?.cap}</span>
          <span className="lb__count">
            {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
        </figcaption>
      </figure>
      <button
        className="lb__nav lb__next"
        aria-label={t('aria.next')}
        onClick={() => onIndex((index + 1) % items.length)}
        type="button"
      >
        ›
      </button>
    </div>
  );
}
