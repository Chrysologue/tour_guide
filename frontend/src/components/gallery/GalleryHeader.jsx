import { Link } from 'react-router-dom';

/**
 * Banner at the top of the gallery pages (album list and single album).
 *
 * Props:
 *  - eyebrow:     string   Small uppercase line above the title
 *  - title:       string
 *  - description: string   Optional paragraph under the title
 *  - meta:        string   Optional small line, e.g. "12 photos"
 *  - backTo:      string   Optional link target for a "back" link, e.g. '/galerie'
 *  - backLabel:   string   Text of the back link
 *  - loading:     boolean  Show placeholder bars instead of the text (data not loaded yet)
 */
export default function GalleryHeader({
  eyebrow = 'Galerie',
  title,
  description,
  meta,
  backTo,
  backLabel = 'Retour',
  loading = false,
}) {
  return (
    <header className="relative overflow-hidden bg-[#2C1A0E] text-[#FBF7EF]">
      {/* Background: warm brown gradient with a soft amber glow */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#4A2C18] via-[#3B2313] to-[#2C1A0E]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C87D28]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-16 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-6 py-14 sm:py-20 lg:px-10">
        {backTo && (
          <Link
            to={backTo}
            className="mb-6 inline-flex items-center gap-2 rounded-full text-sm font-medium text-stone-300 transition hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#2C1A0E]"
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
            {backLabel}
          </Link>
        )}

        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-300 sm:text-sm">
          {eyebrow}
        </p>

        {loading ? (
          <div className="mt-4 animate-pulse space-y-4" role="status" aria-label="Chargement">
            <div className="h-10 w-2/3 max-w-md rounded-lg bg-white/15 sm:h-12" />
            <div className="h-4 w-full max-w-xl rounded bg-white/10" />
            <div className="h-4 w-3/4 max-w-lg rounded bg-white/10" />
          </div>
        ) : (
          <>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              {title}
            </h1>

            {description && (
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-200 sm:text-lg">
                {description}
              </p>
            )}

            {meta && (
              <p className="mt-6 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#FBF7EF] backdrop-blur">
                {meta}
              </p>
            )}
          </>
        )}
      </div>
    </header>
  );
}
