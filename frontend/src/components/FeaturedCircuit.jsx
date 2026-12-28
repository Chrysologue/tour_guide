import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { cloudinaryUrl, cloudinarySrcSet, videoPosterUrl } from '../utils/cloudinary';
import { formatDuration } from '../constants/circuits';

const HIGHLIGHTS_SHOWN = 4;
const PARAGRAPHS_SHOWN = 2;

// Cover sizes: full width of the container (max 1152px) on large screens, full screen width otherwise
const IMAGE_SIZES = '(min-width: 1216px) 1152px, 100vw';
const IMAGE_WIDTHS = [800, 1200, 1600];

function ArrowIcon() {
  return (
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
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

// Grey bars shown in the highlights card while the circuit details are loading
function HighlightsSkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden="true">
      <div className="h-5 w-2/3 rounded bg-[#EFE4D2]" />
      <div className="h-4 w-full rounded bg-[#EFE4D2]" />
      <div className="h-4 w-11/12 rounded bg-[#EFE4D2]" />
      <div className="h-4 w-10/12 rounded bg-[#EFE4D2]" />
      <div className="h-4 w-9/12 rounded bg-[#EFE4D2]" />
    </div>
  );
}

/**
 * The big "À la une" circuit on the home page: cover photo, introduction and main highlights.
 *
 * The list request does not include the description or the highlights, so this block loads the
 * full circuit once (GET /circuits/<slug>). If that fails, the summary is shown instead and the
 * highlights card is simply left out, because the block must still look good without them.
 *
 * Give it a `key` equal to the slug, so a different circuit starts from a clean state.
 * The block fills the height of its parent, so several of them can be stacked and look the same size.
 *
 * Props:
 *  - circuit: { title, slug, summary, location, durationDays, coverImage }  (a card from GET /circuits)
 */
export default function FeaturedCircuit({ circuit }) {
  const [detail, setDetail] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(`/circuits/${encodeURIComponent(circuit.slug)}`, 'GET');
        if (!cancelled) setDetail({ status: 'ready', data });
      } catch {
        if (!cancelled) setDetail({ status: 'error', data: null });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [circuit.slug]);

  const circuitUrl = `/circuits/${encodeURIComponent(circuit.slug)}`;

  const cover = circuit.coverImage;
  const isVideoCover = cover?.type === 'video';
  const src = cover ? (isVideoCover ? videoPosterUrl(cover.url, 1200) : cloudinaryUrl(cover.url, { width: 1200 })) : '';
  const srcSet = cover && !isVideoCover ? cloudinarySrcSet(cover.url, IMAGE_WIDTHS) : undefined;

  // Introduction: the first paragraphs of the description (paragraphs are separated by a blank line)
  const description = detail.data?.description ?? '';
  const paragraphs = description
    .split(/\n\s*\n/)
    .map((text) => text.trim())
    .filter(Boolean)
    .slice(0, PARAGRAPHS_SHOWN);
  if (paragraphs.length === 0 && circuit.summary) paragraphs.push(circuit.summary);

  const highlights = detail.data?.highlights ?? [];
  const visibleHighlights = highlights.slice(0, HIGHLIGHTS_SHOWN);
  const isLoadingDetail = detail.status === 'loading';

  return (
    <article className="h-full overflow-hidden rounded-3xl border border-amber-900/15 bg-[#FBF7EF] shadow-sm">
      {/* Cover (the whole image is a link to the circuit page) */}
      <div className="relative h-72 w-full overflow-hidden bg-gradient-to-br from-[#4A2C18] via-[#6B3F22] to-[#355E3B] sm:h-96">
        <Link
          to={circuitUrl}
          aria-label={`Découvrir le circuit : ${circuit.title}`}
          className="group block h-full w-full focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#C87D28]"
        >
          {src ? (
            <img
              src={src}
              srcSet={srcSet}
              sizes={srcSet ? IMAGE_SIZES : undefined}
              alt={cover.altText || circuit.title}
              decoding="async"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center text-[#FBF7EF]">
              <img
                src="/logo-malaso.jpg"
                alt=""
                className="h-20 w-20 rounded-full border-2 border-amber-200/40 object-cover shadow"
              />
              <span className="mt-3 text-xs uppercase tracking-widest text-amber-200/80">Visuel à venir</span>
            </div>
          )}

          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
            aria-hidden="true"
          />
        </Link>

        {/* Badges and title sit on top of the image; clicks pass through to the link underneath */}
        <div className="pointer-events-none absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
          {circuit.location ? (
            <span className="rounded-full bg-black/50 px-3.5 py-1 text-xs font-semibold text-amber-200 backdrop-blur">
              {circuit.location}
            </span>
          ) : (
            <span />
          )}
          {circuit.durationDays >= 1 && (
            <span className="rounded-full bg-[#C87D28] px-4 py-1 text-xs font-semibold text-white">
              {formatDuration(circuit.durationDays)}
            </span>
          )}
        </div>

        <div className="pointer-events-none absolute bottom-5 left-5 right-5 sm:left-6 sm:right-6">
          <h3 className="text-2xl font-bold leading-snug text-white sm:text-3xl">{circuit.title}</h3>
        </div>
      </div>

      {/* Introduction and highlights */}
      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
        <div className="lg:col-span-7">
          {circuit.summary && paragraphs[0] !== circuit.summary && (
            <p className="text-lg font-semibold leading-snug text-[#4A2C18]">{circuit.summary}</p>
          )}

          <div className={`space-y-4 leading-relaxed text-[#5C3D28] ${circuit.summary ? 'mt-4' : ''}`}>
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <Link
            to={circuitUrl}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#4A2C18] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3B2313] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
          >
            Découvrir ce circuit
            <ArrowIcon />
          </Link>
        </div>

        {(isLoadingDetail || visibleHighlights.length > 0) && (
          <div className="rounded-2xl border border-amber-900/15 bg-white p-6 lg:col-span-5 lg:self-start">
            {isLoadingDetail ? (
              <HighlightsSkeleton />
            ) : (
              <>
                <h4 className="text-lg font-bold text-[#4A2C18]">Les points forts du voyage</h4>
                <ul className="mt-4 space-y-2.5 text-sm text-[#5C3D28]">
                  {visibleHighlights.map((point, index) => (
                    <li key={index} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C87D28]" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                {highlights.length > HIGHLIGHTS_SHOWN && (
                  <Link
                    to={circuitUrl}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C87D28] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
                  >
                    Voir les {highlights.length} points forts
                    <ArrowIcon />
                  </Link>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
