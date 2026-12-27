import { useSearchParams } from 'react-router-dom';
import usePagedResource from '../hooks/usePagedResource';
import useDocumentTitle from '../hooks/useDocumentTitle';
import GalleryHeader from '../components/gallery/GalleryHeader';
import InfiniteSentinel from '../components/gallery/InfiniteSentinel';
import LoadMoreFooter from '../components/gallery/LoadMoreFooter';
import CircuitCard, { CircuitCardSkeleton } from '../components/circuits/CircuitCard';
import CircuitThemeFilter from '../components/circuits/CircuitThemeFilter';
import { CIRCUIT_TAGS, getTagLabel } from '../constants/circuits';

const ENDPOINT = '/circuits';
const PAGE_SIZE = 9;
const SKELETON_COUNT = 6;
const PRIORITY_COUNT = 3; // first cards are loaded right away (visible without scrolling)

const GRID_CLASSES = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8';

// Reads the API answer: { circuits, hasMore, total }
function selectCircuits(data) {
  return {
    items: data?.circuits ?? [],
    hasMore: Boolean(data?.hasMore),
    meta: { total: data?.total ?? 0 },
  };
}

function circuitCountLabel(total) {
  return `${total} circuit${total > 1 ? 's' : ''}`;
}

/**
 * The list of circuits for one theme ('' = all). It loads page by page while the visitor scrolls.
 * The parent gives it key={theme}, so choosing another theme starts a fresh list.
 */
function CircuitList({ theme }) {
  const endpoint = theme ? `${ENDPOINT}?tag=${encodeURIComponent(theme)}` : ENDPOINT;

  const {
    status,
    items: circuits,
    meta,
    hasMore,
    loadingMore,
    error,
    loadMoreError,
    loadMore,
    retry,
  } = usePagedResource({ endpoint, pageSize: PAGE_SIZE, select: selectCircuits });

  return (
    <>
      {/* Loading the first page */}
      {status === 'loading' && (
        <div className={GRID_CLASSES} role="status" aria-label="Chargement des circuits">
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <CircuitCardSkeleton key={index} />
          ))}
        </div>
      )}

      {/* First page failed */}
      {status === 'error' && (
        <div
          role="alert"
          className="mx-auto max-w-md rounded-3xl border border-amber-900/15 bg-white p-8 text-center shadow-sm"
        >
          <h2 className="text-lg font-bold text-[#4A2C18]">Impossible de charger les circuits</h2>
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

      {/* No circuit to show */}
      {status === 'ready' && circuits.length === 0 && (
        <div className="mx-auto max-w-md rounded-3xl border border-dashed border-amber-900/25 bg-white/60 p-10 text-center">
          <h2 className="text-lg font-bold text-[#4A2C18]">
            {theme ? 'Aucun circuit pour ce thème' : 'Bientôt de nouveaux circuits'}
          </h2>
          <p className="mt-2 text-sm text-[#7C5A3C]">
            {theme
              ? `Nous n’avons pas encore de circuit « ${getTagLabel(theme)} ». Essayez un autre thème.`
              : 'Aucun circuit n’est disponible pour le moment. Revenez très vite !'}
          </p>
        </div>
      )}

      {/* Circuits */}
      {status === 'ready' && circuits.length > 0 && (
        <>
          <p className="mb-6 text-center text-sm font-medium text-[#7C5A3C] sm:text-left">
            {circuitCountLabel(meta?.total ?? circuits.length)}
          </p>

          <ul className={GRID_CLASSES}>
            {circuits.map((circuit, index) => (
              <li key={circuit._id}>
                <CircuitCard circuit={circuit} priority={index < PRIORITY_COUNT} />
              </li>
            ))}
          </ul>

          {/* Loads the next page when the visitor scrolls close to the bottom */}
          <InfiniteSentinel
            onVisible={loadMore}
            disabled={!hasMore || loadingMore || Boolean(loadMoreError)}
            watch={circuits.length}
          />

          <LoadMoreFooter
            loadingMore={loadingMore}
            hasMore={hasMore}
            error={loadMoreError}
            onLoadMore={loadMore}
            endLabel="Tous les circuits sont affichés"
          />
        </>
      )}
    </>
  );
}

/**
 * Public circuits page.
 * Route: /circuits   (a theme can be chosen with /circuits?theme=culture)
 */
export default function CircuitsPage() {
  useDocumentTitle('Circuits | Malaso Voyageurs');

  const [searchParams, setSearchParams] = useSearchParams();

  // Only known themes are accepted from the address bar; anything else means "all circuits"
  const requestedTheme = searchParams.get('theme') ?? '';
  const theme = CIRCUIT_TAGS.some((tag) => tag.id === requestedTheme) ? requestedTheme : '';

  function handleThemeChange(nextTheme) {
    setSearchParams(nextTheme ? { theme: nextTheme } : {});
  }

  return (
    <>
      <GalleryHeader
        eyebrow="Circuits"
        title="Nos circuits à Madagascar"
        description="Des itinéraires pensés avec passion pour découvrir la faune, les paysages et les cultures de la Grande Île, en petit groupe ou en famille."
      />

      <section className="bg-[#FBF7EF] text-[#3B2313]">
        <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
          <div className="mb-10">
            <CircuitThemeFilter value={theme} onChange={handleThemeChange} />
          </div>

          <CircuitList key={theme || 'all'} theme={theme} />
        </div>
      </section>
    </>
  );
}
