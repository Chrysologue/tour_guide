import { cloudinaryUrl, cloudinarySrcSet, videoPosterUrl } from '../../utils/cloudinary';

// Grid: 2 columns on phones, 3 on tablets, 4 on large screens
const IMAGE_SIZES = '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw';
const IMAGE_WIDTHS = [300, 600, 900];

// Number of tiles loaded immediately (the ones visible without scrolling)
const EAGER_COUNT = 4;

const GRID_CLASSES = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4';

function PlayBadge() {
  return (
    <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-[#C87D28]">
        <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5" fill="currentColor">
          <path d="M8 5v14l11-7L8 5z" />
        </svg>
      </span>
    </span>
  );
}

function ExpandBadge() {
  return (
    <span
      className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#4A2C18] opacity-0 shadow transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </svg>
    </span>
  );
}

/**
 * Responsive grid of photo thumbnails. Every thumbnail has the same 4:3 frame,
 * so the page does not jump around while images load.
 *
 * Props:
 *  - photos:    [{ _id, url, type, altText }]
 *  - albumName: string   Used in image descriptions when a photo has no title
 *  - onOpen:    (index: number) => void   Called when a thumbnail is clicked
 */
export default function PhotoGrid({ photos, albumName = '', onOpen }) {
  return (
    <ul className={GRID_CLASSES}>
      {photos.map((photo, index) => {
        const isVideo = photo.type === 'video';
        const description = photo.altText || `${albumName} — photo ${index + 1}`.trim();

        const src = isVideo
          ? videoPosterUrl(photo.url, 600)
          : cloudinaryUrl(photo.url, { width: 600 });
        const srcSet = isVideo ? undefined : cloudinarySrcSet(photo.url, IMAGE_WIDTHS);

        return (
          <li key={photo._id}>
            <button
              type="button"
              onClick={() => onOpen(index)}
              aria-label={`${isVideo ? 'Lire la vidéo' : 'Agrandir la photo'} : ${description}`}
              className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#EFE4D2] shadow-sm transition duration-300 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
            >
              {src ? (
                <img
                  src={src}
                  srcSet={srcSet}
                  sizes={srcSet ? IMAGE_SIZES : undefined}
                  alt={description}
                  loading={index < EAGER_COUNT ? 'eager' : 'lazy'}
                  decoding="async"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-xs font-medium text-[#7C5A3C]/60">
                  {isVideo ? 'Vidéo' : 'Image indisponible'}
                </span>
              )}

              {/* Darkens slightly on hover */}
              <span
                className="pointer-events-none absolute inset-0 bg-[#2C1A0E]/0 transition duration-300 group-hover:bg-[#2C1A0E]/25"
                aria-hidden="true"
              />

              {isVideo ? <PlayBadge /> : <ExpandBadge />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Placeholder grid shown while the first photos load. */
export function PhotoGridSkeleton({ count = 8 }) {
  return (
    <ul className={GRID_CLASSES} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <li key={index} className="aspect-[4/3] animate-pulse rounded-2xl bg-[#EFE4D2]" />
      ))}
    </ul>
  );
}
