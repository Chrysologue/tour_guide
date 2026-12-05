import { Link } from 'react-router-dom';
import { cloudinaryUrl, cloudinarySrcSet, videoPosterUrl } from '../../utils/cloudinary';

// Card image sizes: 1 column on phones, 2 on tablets, 3 on large screens
const IMAGE_SIZES = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw';
const IMAGE_WIDTHS = [400, 800, 1200];

function photoCountLabel(count) {
  return `${count} photo${count > 1 ? 's' : ''}`;
}

/**
 * Card for one album on the public gallery page.
 * Clicking it opens the album page (/galerie/<slug>).
 *
 * Props:
 *  - album: { name, slug, description, count, coverUrl, coverType }
 *  - priority: boolean  Load the image right away (use for the first cards, above the fold)
 */
export default function AlbumCard({ album, priority = false }) {
  const isVideoCover = album.coverType === 'video';

  // Videos show a still frame; images use responsive sizes
  const src = isVideoCover
    ? videoPosterUrl(album.coverUrl, 800)
    : cloudinaryUrl(album.coverUrl, { width: 800 });
  const srcSet = isVideoCover ? undefined : cloudinarySrcSet(album.coverUrl, IMAGE_WIDTHS);

  return (
    <Link
      to={`/galerie/${encodeURIComponent(album.slug)}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-amber-900/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
    >
      {/* Cover */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE4D2]">
        {src ? (
          <img
            src={src}
            srcSet={srcSet}
            sizes={srcSet ? IMAGE_SIZES : undefined}
            alt={`Album ${album.name}`}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-medium text-[#7C5A3C]/60">
            Aucune image
          </div>
        )}

        {/* Soft shade at the bottom for contrast */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
          aria-hidden="true"
        />

        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#4A2C18] shadow-sm backdrop-blur">
          {photoCountLabel(album.count)}
        </span>
      </div>

      {/* Text */}
      <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-[#3B2313] transition-colors group-hover:text-[#C87D28] sm:text-xl">
          {album.name}
        </h2>

        <p className="line-clamp-3 text-sm leading-relaxed text-[#7C5A3C]">
          {album.description}
        </p>

        <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-[#C87D28]">
          Découvrir l’album
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </Link>
  );
}

/** Placeholder with the same shape as AlbumCard, shown while albums load. */
export function AlbumCardSkeleton() {
  return (
    <div
      className="animate-pulse overflow-hidden rounded-3xl border border-amber-900/10 bg-white"
      aria-hidden="true"
    >
      <div className="aspect-[4/3] bg-[#EFE4D2]" />
      <div className="space-y-3 p-5 sm:p-6">
        <div className="h-5 w-2/3 rounded bg-[#EFE4D2]" />
        <div className="h-3 w-full rounded bg-[#F4ECDD]" />
        <div className="h-3 w-5/6 rounded bg-[#F4ECDD]" />
        <div className="h-3 w-1/3 rounded bg-[#EFE4D2]" />
      </div>
    </div>
  );
}
