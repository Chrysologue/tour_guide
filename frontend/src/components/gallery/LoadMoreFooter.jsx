/**
 * Status line shown under an infinite list. It shows exactly one of:
 *  - an error message with a "Réessayer" button (a page failed to load),
 *  - a loading spinner (a page is loading),
 *  - a "Voir plus" button (fallback for visitors whose browser cannot auto-load),
 *  - an end-of-list message (everything has been loaded).
 *
 * Props:
 *  - loadingMore: boolean
 *  - hasMore:     boolean
 *  - error:       string    Error message of the last failed "load more" (empty if none)
 *  - onLoadMore:  () => void
 *  - endLabel:    string    Text shown when there is nothing more to load
 */
export default function LoadMoreFooter({
  loadingMore,
  hasMore,
  error = '',
  onLoadMore,
  endLabel = 'Vous avez tout vu',
}) {
  if (error) {
    return (
      <div role="alert" className="mt-12 flex flex-col items-center gap-3 text-center">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          type="button"
          onClick={onLoadMore}
          className="rounded-full bg-[#4A2C18] px-6 py-2.5 text-sm font-semibold text-[#FBF7EF] transition hover:bg-[#6B3F22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (loadingMore) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-12 flex items-center justify-center gap-3 text-sm text-[#7C5A3C]"
      >
        <span
          className="h-5 w-5 animate-spin rounded-full border-2 border-amber-900/20 border-t-[#C87D28]"
          aria-hidden="true"
        />
        Chargement…
      </div>
    );
  }

  if (hasMore) {
    return (
      <div className="mt-12 flex justify-center">
        <button
          type="button"
          onClick={onLoadMore}
          className="rounded-full border border-amber-900/20 bg-white px-6 py-2.5 text-sm font-semibold text-[#4A2C18] transition hover:border-[#C87D28] hover:text-[#C87D28] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
        >
          Voir plus
        </button>
      </div>
    );
  }

  return (
    <p className="mt-12 text-center text-xs font-semibold uppercase tracking-[0.25em] text-[#7C5A3C]/70">
      {endLabel}
    </p>
  );
}
