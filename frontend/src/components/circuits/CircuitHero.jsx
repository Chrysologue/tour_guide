import { Link } from 'react-router-dom';
import { cloudinaryUrl, cloudinarySrcSet, videoPosterUrl } from '../../utils/cloudinary';
import { formatDuration, getTagLabel } from '../../constants/circuits';

const IMAGE_WIDTHS = [800, 1200, 1600, 2000];

function Chip({ children }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#FBF7EF] backdrop-blur">
      {children}
    </span>
  );
}

/**
 * Big banner at the top of a circuit page: the cover photo with the title over it.
 * If the circuit has no cover, a warm brown background is used instead.
 *
 * Props:
 *  - circuit: { title, summary, location, durationDays, tags, coverImage }
 *             (the shape returned by GET /circuits/:slug)
 */
export default function CircuitHero({ circuit }) {
  const cover = circuit.coverImage;
  const isVideoCover = cover?.type === 'video';

  // A video cover shows a still frame
  const src = cover ? (isVideoCover ? videoPosterUrl(cover.url, 1600) : cloudinaryUrl(cover.url, { width: 1600 })) : '';
  const srcSet = cover && !isVideoCover ? cloudinarySrcSet(cover.url, IMAGE_WIDTHS) : undefined;

  const hasDuration = circuit.durationDays >= 1;
  const tags = circuit.tags ?? [];

  return (
    <header className="relative isolate overflow-hidden bg-[#2C1A0E] text-[#FBF7EF]">
      {/* Background: the cover photo, or a brown gradient when there is none */}
      {src ? (
        <img
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? '100vw' : undefined}
          alt={cover.altText || circuit.title}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
      ) : (
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-br from-[#4A2C18] via-[#3B2313] to-[#2C1A0E]"
          aria-hidden="true"
        />
      )}

      {/* Dark shade so the text stays readable on any photo */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2C1A0E]/90 via-[#2C1A0E]/45 to-[#2C1A0E]/30"
        aria-hidden="true"
      />

      <div className="mx-auto flex min-h-[26rem] max-w-7xl flex-col justify-between px-6 pb-10 pt-8 sm:min-h-[32rem] sm:pb-14 lg:min-h-[36rem] lg:px-10">
        <Link
          to="/circuits"
          className="inline-flex w-fit items-center gap-2 rounded-full text-sm font-medium text-stone-200 transition hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#2C1A0E]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          Tous les circuits
        </Link>

        <div className="mt-16">
          {circuit.location && (
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300 sm:text-sm">
              {circuit.location}
            </p>
          )}

          <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-tight tracking-tight drop-shadow sm:text-5xl lg:text-6xl">
            {circuit.title}
          </h1>

          {circuit.summary && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-100 sm:text-lg">{circuit.summary}</p>
          )}

          {(hasDuration || tags.length > 0) && (
            <div className="mt-6 flex flex-wrap gap-2">
              {hasDuration && <Chip>{formatDuration(circuit.durationDays)}</Chip>}
              {tags.map((tag) => (
                <Chip key={tag}>{getTagLabel(tag)}</Chip>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
