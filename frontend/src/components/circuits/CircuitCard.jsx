import { Link } from 'react-router-dom';
import { cloudinaryUrl, cloudinarySrcSet, videoPosterUrl } from '../../utils/cloudinary';
import { formatDuration, getTagLabel } from '../../constants/circuits';

// Card image sizes: 1 column on phones, 2 on tablets, 3 on large screens
const IMAGE_SIZES = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw';
const IMAGE_WIDTHS = [400, 800, 1200];

const MAX_TAGS_SHOWN = 2;

/**
 * Card for one circuit on the public circuits page.
 * Clicking it opens the circuit page (/circuits/<slug>).
 *
 * Props:
 *  - circuit:  { title, slug, summary, location, durationDays, stops, tags, isFeatured, coverImage }
 *              (the shape returned by GET /circuits)
 *  - priority: boolean  Load the image right away (use for the first cards, above the fold)
 */
export default function CircuitCard({ circuit, priority = false }) {
  const cover = circuit.coverImage;
  const isVideoCover = cover?.type === 'video';

  // Videos show a still frame; images use responsive sizes
  const src = cover ? (isVideoCover ? videoPosterUrl(cover.url, 800) : cloudinaryUrl(cover.url, { width: 800 })) : '';
  const srcSet = cover && !isVideoCover ? cloudinarySrcSet(cover.url, IMAGE_WIDTHS) : undefined;

  const tags = (circuit.tags ?? []).slice(0, MAX_TAGS_SHOWN);
  const hasDuration = circuit.durationDays >= 1;

  return (
    <Link
      to={`/circuits/${encodeURIComponent(circuit.slug)}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-amber-900/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
    >
      {/* Cover */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE4D2]">
        {src ? (
          <img
            src={src}
            srcSet={srcSet}
            sizes={srcSet ? IMAGE_SIZES : undefined}
            alt={cover.altText || circuit.title}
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"
          aria-hidden="true"
        />

        {circuit.isFeatured && (
          <span className="absolute left-3 top-3 rounded-full bg-[#C87D28] px-3 py-1 text-xs font-semibold text-white shadow-sm">
            À la une
          </span>
        )}

        {hasDuration && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#4A2C18] shadow-sm backdrop-blur">
            {formatDuration(circuit.durationDays)}
          </span>
        )}
      </div>

      {/* Text */}
      <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
        {circuit.location && (
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C87D28]">
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {circuit.location}
          </p>
        )}

        <h2 className="text-lg font-bold tracking-tight text-[#3B2313] transition-colors group-hover:text-[#C87D28] sm:text-xl">
          {circuit.title}
        </h2>

        {circuit.summary && (
          <p className="line-clamp-3 text-sm leading-relaxed text-[#7C5A3C]">{circuit.summary}</p>
        )}

        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-2 pt-1">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-[#FBF7EF] px-3 py-1 text-xs font-medium text-[#7C5A3C] ring-1 ring-amber-900/10"
              >
                {getTagLabel(tag)}
              </li>
            ))}
          </ul>
        )}

        <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-[#C87D28]">
          Voir le circuit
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

/** Placeholder with the same shape as CircuitCard, shown while circuits load. */
export function CircuitCardSkeleton() {
  return (
    <div
      className="animate-pulse overflow-hidden rounded-3xl border border-amber-900/10 bg-white"
      aria-hidden="true"
    >
      <div className="aspect-[4/3] bg-[#EFE4D2]" />
      <div className="space-y-3 p-5 sm:p-6">
        <div className="h-3 w-1/3 rounded bg-[#EFE4D2]" />
        <div className="h-5 w-2/3 rounded bg-[#EFE4D2]" />
        <div className="h-3 w-full rounded bg-[#F4ECDD]" />
        <div className="h-3 w-5/6 rounded bg-[#F4ECDD]" />
        <div className="h-6 w-1/2 rounded-full bg-[#F4ECDD]" />
      </div>
    </div>
  );
}
