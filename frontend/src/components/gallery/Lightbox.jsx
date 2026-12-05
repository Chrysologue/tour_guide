import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cloudinaryUrl, videoPosterUrl } from '../../utils/cloudinary';

const FULL_WIDTH = 1800; // width requested for the large photo
const PLACEHOLDER_WIDTH = 400; // small version shown (blurred) while the large one loads
const SWIPE_THRESHOLD = 50; // pixels of horizontal movement that count as a swipe
const LOAD_AHEAD = 3; // ask for more photos when this close to the end of the loaded ones

/* ---------- Icons ---------- */
function Icon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 sm:h-6 sm:w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/* ---------- Previous / next button ---------- */
function NavButton({ direction, onClick, disabled }) {
  const isPrev = direction === 'prev';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isPrev ? 'Photo précédente' : 'Photo suivante'}
      className={`absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-[#C87D28] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-12 sm:w-12 ${
        isPrev ? 'left-2 sm:left-4' : 'right-2 sm:right-4'
      } ${disabled ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <Icon>{isPrev ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}</Icon>
    </button>
  );
}

/* ---------- One photo or video ---------- */
// Rendered with key={photo._id}, so its "loaded" state starts fresh for every photo.
function Slide({ photo, alt }) {
  const [loaded, setLoaded] = useState(false);

  if (photo.type === 'video') {
    return (
      <video
        src={photo.url}
        poster={videoPosterUrl(photo.url, 1200) ?? undefined}
        controls
        playsInline
        preload="metadata"
        className="max-h-full max-w-full rounded-lg bg-black shadow-2xl"
      />
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {/* Small blurred version (usually already cached from the grid) while the large one loads */}
      <img
        src={cloudinaryUrl(photo.url, { width: PLACEHOLDER_WIDTH })}
        alt=""
        aria-hidden="true"
        className={`absolute max-h-full max-w-full scale-105 object-contain blur-md transition-opacity duration-300 ${
          loaded ? 'opacity-0' : 'opacity-60'
        }`}
      />

      <img
        ref={(element) => {
          // The image may already be in the browser cache and finished before React listens
          if (element?.complete && element.naturalWidth > 0) setLoaded(true);
        }}
        src={cloudinaryUrl(photo.url, { width: FULL_WIDTH })}
        alt={alt}
        onLoad={() => setLoaded(true)}
        draggable="false"
        className={`relative max-h-full max-w-full select-none object-contain shadow-2xl transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

/**
 * Full-screen photo viewer with previous / next navigation.
 *
 * Features: keyboard (← → Esc), swipe on touch screens, focus kept inside the viewer,
 * page scroll locked while open, neighbouring photos preloaded, videos supported.
 *
 * Props:
 *  - photos:       [{ _id, url, type, altText }]  Photos loaded so far
 *  - index:        number    Index (in `photos`) of the photo to show
 *  - total:        number    Total number of photos in the album (may exceed photos.length)
 *  - hasMore:      boolean   More photos can still be loaded
 *  - loadingMore:  boolean   A page of photos is loading
 *  - loadMoreError: string   Message of the last failed load (stops automatic loading)
 *  - albumName:    string
 *  - onClose:      () => void
 *  - onChange:     (newIndex: number) => void
 *  - onNeedMore:   () => void   Called when the visitor nears the last loaded photo
 */
export default function Lightbox({
  photos,
  index,
  total,
  hasMore,
  loadingMore,
  loadMoreError = '',
  albumName = '',
  onClose,
  onChange,
  onNeedMore,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const touchStartRef = useRef(null);

  const photo = photos[index];
  const canGoPrev = index > 0;
  const canGoNext = index < photos.length - 1;

  const goPrev = useCallback(() => {
    if (index > 0) onChange(index - 1);
  }, [index, onChange]);

  const goNext = useCallback(() => {
    if (index < photos.length - 1) onChange(index + 1);
  }, [index, photos.length, onChange]);

  /* Keyboard: Esc closes, arrows navigate, Tab stays inside the viewer */
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      // Arrow keys seek inside a focused video, so don't navigate then
      const onVideo = event.target instanceof HTMLVideoElement;

      if (event.key === 'ArrowLeft' && !onVideo) {
        goPrev();
      } else if (event.key === 'ArrowRight' && !onVideo) {
        goNext();
      } else if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll(
          'button:not([disabled]), video[controls], a[href]'
        );
        if (!focusable || focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, goPrev, goNext]);

  /* Lock page scroll, move focus into the viewer, and give focus back on close */
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, []);

  /* Preload the neighbouring photos so previous / next feel instant */
  useEffect(() => {
    [index - 1, index + 1].forEach((neighbourIndex) => {
      const neighbour = photos[neighbourIndex];
      if (neighbour && neighbour.type !== 'video') {
        const image = new Image();
        image.src = cloudinaryUrl(neighbour.url, { width: FULL_WIDTH });
      }
    });
  }, [index, photos]);

  /* Load the next page of photos when the visitor nears the end of the loaded ones */
  useEffect(() => {
    if (hasMore && !loadingMore && !loadMoreError && index >= photos.length - LOAD_AHEAD) {
      onNeedMore();
    }
  }, [index, photos.length, hasMore, loadingMore, loadMoreError, onNeedMore]);

  /* Swipe */
  function handleTouchStart(event) {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    // Only horizontal swipes count; vertical movement is probably scrolling
    if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY)) return;

    if (deltaX < 0) goNext();
    else goPrev();
  }

  if (!photo) return null;

  const photoTitle = photo.altText || '';
  const imageAlt = photoTitle || `${albumName} — photo ${index + 1}`.trim();

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Photos de l’album ${albumName}`}
      className="fixed inset-0 z-[100] flex flex-col bg-[#1A0F07]/95 text-[#FBF7EF] backdrop-blur-sm"
    >
      {/* Top bar: counter and close */}
      <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
        <p className="text-sm font-medium tabular-nums text-stone-300" aria-live="polite">
          {index + 1} / {Math.max(total, photos.length)}
        </p>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-[#C87D28] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-11 sm:w-11"
        >
          <Icon>
            <path d="M6 6l12 12M18 6L6 18" />
          </Icon>
        </button>
      </div>

      {/* Stage: the photo and the previous / next buttons */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-20"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={(event) => {
          // Clicking the dark area around the photo closes the viewer
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <NavButton direction="prev" onClick={goPrev} disabled={!canGoPrev} />

        <div className="flex h-full w-full items-center justify-center">
          <Slide key={photo._id} photo={photo} alt={imageAlt} />
        </div>

        <NavButton direction="next" onClick={goNext} disabled={!canGoNext} />

        {loadingMore && !canGoNext && (
          <span
            className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin rounded-full border-2 border-white/30 border-t-white sm:right-6"
            role="status"
            aria-label="Chargement des photos suivantes"
          />
        )}
      </div>

      {/* Caption */}
      <div className="px-4 pb-5 pt-3 text-center sm:px-6 sm:pb-6">
        {photoTitle && <p className="text-sm font-medium sm:text-base">{photoTitle}</p>}
        {albumName && <p className="mt-0.5 text-xs text-stone-400">{albumName}</p>}
      </div>
    </div>,
    document.body
  );
}
