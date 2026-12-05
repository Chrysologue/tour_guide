import usePagedResource from '../hooks/usePagedResource';
import useDocumentTitle from '../hooks/useDocumentTitle';
import GalleryHeader from '../components/gallery/GalleryHeader';
import AlbumCard, { AlbumCardSkeleton } from '../components/gallery/AlbumCard';
import InfiniteSentinel from '../components/gallery/InfiniteSentinel';
import LoadMoreFooter from '../components/gallery/LoadMoreFooter';

const ENDPOINT = '/albums/public/list';
const PAGE_SIZE = 12;
const SKELETON_COUNT = 6;
const PRIORITY_COUNT = 3; // first cards are loaded right away (visible without scrolling)

const GRID_CLASSES = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8';

// Reads the API answer: { albums, hasMore, total }
function selectAlbums(data) {
  return {
    items: data?.albums ?? [],
    hasMore: Boolean(data?.hasMore),
    meta: { total: data?.total ?? 0 },
  };
}

function albumCountLabel(total) {
  return `${total} album${total > 1 ? 's' : ''}`;
}

/**
 * Public gallery page: one card per album, loaded page by page while scrolling.
 * Route: /galerie
 */
export default function GalleryPage() {
  useDocumentTitle('Galerie | Malaso Voyageurs');

  const {
    status,
    items: albums,
    meta,
    hasMore,
    loadingMore,
    error,
    loadMoreError,
    loadMore,
    retry,
  } = usePagedResource({ endpoint: ENDPOINT, pageSize: PAGE_SIZE, select: selectAlbums });

  const isReady = status === 'ready';

  return (
    <>
      <GalleryHeader
        eyebrow="Galerie"
        title="Madagascar en images"
        description="Parcourez nos albums et laissez-vous inspirer par les paysages, les rencontres et les moments vécus lors de nos circuits."
        meta={isReady && meta?.total > 0 ? albumCountLabel(meta.total) : undefined}
      />

      <section className="bg-[#FBF7EF] text-[#3B2313]">
        <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
          {/* Loading the first page */}
          {status === 'loading' && (
            <div className={GRID_CLASSES} role="status" aria-label="Chargement des albums">
              {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
                <AlbumCardSkeleton key={index} />
              ))}
            </div>
          )}

          {/* First page failed */}
          {status === 'error' && (
            <div
              role="alert"
              className="mx-auto max-w-md rounded-3xl border border-amber-900/15 bg-white p-8 text-center shadow-sm"
            >
              <h2 className="text-lg font-bold text-[#4A2C18]">Impossible de charger la galerie</h2>
              <p className="mt-2 text-sm text-[#7C5A3C]">{error}</p>
              <button
                type="button"
                onClick={retry}
                className="mt-6 rounded-full bg-[#4A2C18] px-6 py-2.5 text-sm font-semibold text-[#FBF7EF] transition hover:bg-[#6B3F22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
              >
                Réessayer
              </button>
            </div>
          )}

          {/* No album yet */}
          {isReady && albums.length === 0 && (
            <div className="mx-auto max-w-md rounded-3xl border border-dashed border-amber-900/25 bg-white/60 p-10 text-center">
              <h2 className="text-lg font-bold text-[#4A2C18]">Bientôt de nouvelles photos</h2>
              <p className="mt-2 text-sm text-[#7C5A3C]">
                Aucun album n’est disponible pour le moment. Revenez très vite !
              </p>
            </div>
          )}

          {/* Albums */}
          {isReady && albums.length > 0 && (
            <>
              <ul className={GRID_CLASSES}>
                {albums.map((album, index) => (
                  <li key={album._id}>
                    <AlbumCard album={album} priority={index < PRIORITY_COUNT} />
                  </li>
                ))}
              </ul>

              {/* Loads the next page when the visitor scrolls close to the bottom */}
              <InfiniteSentinel
                onVisible={loadMore}
                disabled={!hasMore || loadingMore || Boolean(loadMoreError)}
                watch={albums.length}
              />

              <LoadMoreFooter
                loadingMore={loadingMore}
                hasMore={hasMore}
                error={loadMoreError}
                onLoadMore={loadMore}
                endLabel="Tous les albums sont affichés"
              />
            </>
          )}
        </div>
      </section>
    </>
  );
}
