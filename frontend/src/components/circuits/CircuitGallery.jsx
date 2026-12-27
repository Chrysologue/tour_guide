import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import PhotoGrid from '../gallery/PhotoGrid';
import Lightbox from '../gallery/Lightbox';

const INITIAL_COUNT = 12; // photos shown before "Voir toutes les photos"

// The viewer never has more photos to load: the whole gallery arrives with the circuit
const noop = () => {};

/**
 * Photo gallery of a circuit, with the full-screen viewer.
 * Nothing is shown when the circuit has no gallery photos.
 *
 * The open photo is kept in the address (?photo=3), so the browser's back button
 * closes the viewer, and a link can open directly on one photo.
 *
 * Props:
 *  - photos: [{ _id, url, type, altText }]
 *  - title:  string   Name of the circuit (used in image descriptions)
 */
export default function CircuitGallery({ photos, title = '' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [showAll, setShowAll] = useState(false);

  const list = photos ?? [];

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
      navigate(-1); // we opened it ourselves: go back to the page entry
    } else {
      navigate({ search: '' }, { replace: true }); // arrived from a shared link
    }
  }, [navigate, location.state]);

  if (list.length === 0) return null;

  const visible = showAll ? list : list.slice(0, INITIAL_COUNT);
  const hiddenCount = list.length - visible.length;
  const showLightbox = openIndex !== null && openIndex < list.length;

  return (
    <section aria-labelledby="circuit-gallery-title" className="bg-white text-[#3B2313]">
      <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
        <h2 id="circuit-gallery-title" className="text-2xl font-bold tracking-tight text-[#4A2C18] sm:text-3xl">
          Photos du circuit
        </h2>
        <p className="mt-2 text-sm text-[#7C5A3C] sm:text-base">
          {list.length} photo{list.length > 1 ? 's' : ''} · touchez une photo pour l’agrandir.
        </p>

        <div className="mt-8 sm:mt-10">
          <PhotoGrid photos={visible} albumName={title} onOpen={openPhoto} />
        </div>

        {hiddenCount > 0 && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="rounded-full bg-[#4A2C18] px-6 py-2.5 text-sm font-semibold text-[#FBF7EF] transition hover:bg-[#6B3F22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
            >
              Voir toutes les photos ({list.length})
            </button>
          </div>
        )}
      </div>

      {/* Full-screen viewer (always has the whole gallery, even the photos not shown in the grid yet) */}
      {showLightbox && (
        <Lightbox
          photos={list}
          index={openIndex}
          total={list.length}
          hasMore={false}
          loadingMore={false}
          albumName={title}
          onClose={closeLightbox}
          onChange={changePhoto}
          onNeedMore={noop}
        />
      )}
    </section>
  );
}
