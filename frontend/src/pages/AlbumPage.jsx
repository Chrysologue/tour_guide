import { useCallback } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import usePagedResource from '../hooks/usePagedResource';
import useDocumentTitle from '../hooks/useDocumentTitle';
import GalleryHeader from '../components/gallery/GalleryHeader';
import PhotoGrid, { PhotoGridSkeleton } from '../components/gallery/PhotoGrid';
import Lightbox from '../components/gallery/Lightbox';
import InfiniteSentinel from '../components/gallery/InfiniteSentinel';
import LoadMoreFooter from '../components/gallery/LoadMoreFooter';

const PAGE_SIZE = 48;

// Reads the API answer: { album, photos, hasMore, total }
function selectPhotos(data) {
  return {
    items: data?.photos ?? [],
    hasMore: Boolean(data?.hasMore),
    meta: { album: data?.album ?? null, total: data?.total ?? 0 },
  };
}

function photoCountLabel(total) {
  return `${total} photo${total > 1 ? 's' : ''}`;
}

const primaryButton =
  'inline-flex items-center justify-center rounded-full bg-[#4A2C18] px-6 py-2.5 text-sm font-semibold text-[#FBF7EF] transition hover:bg-[#6B3F22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2';

/**
 * One album: description, photo grid (loaded page by page) and the full-screen viewer.
 * Route: /galerie/:slug
 *
 * The open photo is kept in the address (?photo=3). This means that:
 *  - the browser's back button closes the viewer instead of leaving the page,
 *  - a visitor can share a link that opens directly on one photo.
 */
function AlbumView({ slug }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const {
    status,
    items: photos,
    meta,
    hasMore,
    loadingMore,
    error,
    errorStatus,
    loadMoreError,
    loadMore,
    retry,
  } = usePagedResource({
    endpoint: `/albums/${encodeURIComponent(slug)}`,
    pageSize: PAGE_SIZE,
    select: selectPhotos,
  });

  const album = meta?.album ?? null;
  const total = meta?.total ?? 0;

  useDocumentTitle(album ? `${album.name} | Galerie | Malaso Voyageurs` : undefined);

  /* ---------- Viewer state, stored in the address (?photo=N, starting at 1) ---------- */
  const photoParam = Number.parseInt(searchParams.get('photo') ?? '', 10);
  const openIndex = Number.isInteger(photoParam) && photoParam >= 1 ? photoParam - 1 : null;

  // Opening adds a history entry, so "back" closes the viewer
  const openPhoto = useCallback(
    (index) => {
      navigate({ search: `?photo=${index + 1}` }, { state: { lightbox: true } });
    },
    [navigate]
  );

  // Moving between photos replaces the entry, so "back" does not step through every photo
  const changePhoto = useCallback(
    (index) => {
      navigate({ search: `?photo=${index + 1}` }, { replace: true, state: location.state });
    },
    [navigate, location.state]
  );

  const closeLightbox = useCallback(() => {
    if (location.state?.lightbox) {
      navigate(-1); // we opened it ourselves: go back to the grid entry
    } else {
      navigate({ search: '' }, { replace: true }); // arrived from a shared link
    }
  }, [navigate, location.state]);

  const isReady = status === 'ready';
  const showLightbox = isReady && openIndex !== null && openIndex < photos.length;

  /* ---------- Header ---------- */
  let header;
  if (status === 'loading') {
    header = <GalleryHeader loading backTo="/galerie" backLabel="Toute la galerie" />;
  } else if (status === 'error') {
    header = (
      <GalleryHeader
        title={errorStatus === 404 ? 'Album introuvable' : 'Une erreur est survenue'}
        backTo="/galerie"
        backLabel="Toute la galerie"
      />
    );
  } else {
    header = (
      <GalleryHeader
        title={album?.name ?? 'Album'}
        description={album?.description}
        meta={total > 0 ? photoCountLabel(total) : undefined}
        backTo="/galerie"
        backLabel="Toute la galerie"
      />
    );
  }

  return (
    <>
      {header}

      <section className="bg-[#FBF7EF] text-[#3B2313]">
        <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
          {/* Loading the first page */}
          {status === 'loading' && (
            <div role="status" aria-label="Chargement des photos">
              <PhotoGridSkeleton />
            </div>
          )}

          {/* First page failed */}
          {status === 'error' && (
            <div
              role="alert"
              className="mx-auto max-w-md rounded-3xl border border-amber-900/15 bg-white p-8 text-center shadow-sm"
            >
              <h2 className="text-lg font-bold text-[#4A2C18]">
                {errorStatus === 404 ? 'Cet album n’existe pas' : 'Impossible de charger l’album'}
              </h2>
              <p className="mt-2 text-sm text-[#7C5A3C]">
                {errorStatus === 404
                  ? 'Il a peut-être été supprimé ou son adresse a changé.'
                  : error}
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {errorStatus !== 404 && (
                  <button type="button" onClick={retry} className={primaryButton}>
                    Réessayer
                  </button>
                )}
                <Link
                  to="/galerie"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-[#C87D28] transition hover:text-[#b06b1e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28]"
                >
                  Voir tous les albums
                </Link>
              </div>
            </div>
          )}

          {/* Album without photos */}
          {isReady && photos.length === 0 && (
            <div className="mx-auto max-w-md rounded-3xl border border-dashed border-amber-900/25 bg-white/60 p-10 text-center">
              <h2 className="text-lg font-bold text-[#4A2C18]">Cet album est encore vide</h2>
              <p className="mt-2 text-sm text-[#7C5A3C]">
                Les photos arriveront bientôt. Revenez nous voir !
              </p>
            </div>
          )}

          {/* Photos */}
          {isReady && photos.length > 0 && (
            <>
              <PhotoGrid photos={photos} albumName={album?.name ?? ''} onOpen={openPhoto} />

              {/* Loads the next page when the visitor scrolls close to the bottom */}
              <InfiniteSentinel
                onVisible={loadMore}
                disabled={!hasMore || loadingMore || Boolean(loadMoreError)}
                watch={photos.length}
              />

              <LoadMoreFooter
                loadingMore={loadingMore}
                hasMore={hasMore}
                error={loadMoreError}
                onLoadMore={loadMore}
                endLabel="Fin de l’album"
              />

              <div className="mt-10 flex justify-center">
                <Link to="/galerie" className={primaryButton}>
                  Voir les autres albums
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Full-screen viewer */}
      {showLightbox && (
        <Lightbox
          photos={photos}
          index={openIndex}
          total={total}
          hasMore={hasMore}
          loadingMore={loadingMore}
          loadMoreError={loadMoreError}
          albumName={album?.name ?? ''}
          onClose={closeLightbox}
          onChange={changePhoto}
          onNeedMore={loadMore}
        />
      )}
    </>
  );
}

export default function AlbumPage() {
  const { slug } = useParams();

  // key={slug}: opening another album starts from a clean state
  return <AlbumView key={slug} slug={slug} />;
}
