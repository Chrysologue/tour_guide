import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import useDocumentTitle from '../hooks/useDocumentTitle';
import GalleryHeader from '../components/gallery/GalleryHeader';
import CircuitHero from '../components/circuits/CircuitHero';
import CircuitRoute from '../components/circuits/CircuitRoute';
import CircuitOverview from '../components/circuits/CircuitOverview';
import CircuitItinerary from '../components/circuits/CircuitItinerary';
import CircuitInclusions from '../components/circuits/CircuitInclusions';
import CircuitGallery from '../components/circuits/CircuitGallery';
import OtherCircuits from '../components/circuits/OtherCircuits';
import CircuitQuoteButton from '../components/circuits/CircuitQuoteButton';
import QuoteModal from '../components/circuits/QuoteModal';

const primaryButton =
  'inline-flex items-center justify-center rounded-full bg-[#4A2C18] px-6 py-2.5 text-sm font-semibold text-[#FBF7EF] transition hover:bg-[#6B3F22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2';

/**
 * Loads one published circuit and shows it.
 * The parent gives it key={slug}, so going from one circuit to another starts fresh.
 */
function CircuitView({ slug }) {
  const [state, setState] = useState({ status: 'loading', circuit: null, error: '', errorStatus: null });
  const [attempt, setAttempt] = useState(0);
  const [quoteOpen, setQuoteOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const circuit = await apiRequest(`/circuits/${encodeURIComponent(slug)}`, 'GET');
        if (!cancelled) setState({ status: 'ready', circuit, error: '', errorStatus: null });
      } catch (err) {
        if (!cancelled) {
          setState({
            status: 'error',
            circuit: null,
            error: err?.message || 'Une erreur est survenue. Veuillez réessayer.',
            errorStatus: err?.status ?? null,
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [slug, attempt]);

  function retry() {
    setState({ status: 'loading', circuit: null, error: '', errorStatus: null });
    setAttempt((n) => n + 1);
  }

  const { status, circuit, error, errorStatus } = state;

  useDocumentTitle(circuit ? `${circuit.title} | Circuits | Malaso Voyageurs` : undefined);

  /* ---------- Loading ---------- */
  if (status === 'loading') {
    return <GalleryHeader loading eyebrow="Circuit" backTo="/circuits" backLabel="Tous les circuits" />;
  }

  /* ---------- Error / not found ---------- */
  if (status === 'error') {
    const notFound = errorStatus === 404;
    return (
      <>
        <GalleryHeader
          eyebrow="Circuit"
          title={notFound ? 'Circuit introuvable' : 'Une erreur est survenue'}
          backTo="/circuits"
          backLabel="Tous les circuits"
        />
        <section className="bg-[#FBF7EF] text-[#3B2313]">
          <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
            <div
              role="alert"
              className="mx-auto max-w-md rounded-3xl border border-amber-900/15 bg-white p-8 text-center shadow-sm"
            >
              <h2 className="text-lg font-bold text-[#4A2C18]">
                {notFound ? 'Ce circuit n’existe pas' : 'Impossible de charger le circuit'}
              </h2>
              <p className="mt-2 text-sm text-[#7C5A3C]">
                {notFound ? 'Il a peut-être été retiré ou son adresse a changé.' : error}
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {!notFound && (
                  <button type="button" onClick={retry} className={primaryButton}>
                    Réessayer
                  </button>
                )}
                <Link to="/circuits" className={primaryButton}>
                  Voir tous les circuits
                </Link>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  /* ---------- The circuit ---------- */
  return (
    <>
      <CircuitHero circuit={circuit} />
      <CircuitRoute stops={circuit.stops} />
      <CircuitOverview description={circuit.description} highlights={circuit.highlights} />
      <CircuitItinerary itinerary={circuit.itinerary} />
      <CircuitInclusions included={circuit.included} notIncluded={circuit.notIncluded} />
      <CircuitGallery photos={circuit.gallery} title={circuit.title} />
      <OtherCircuits currentSlug={circuit.slug} />

      <CircuitQuoteButton onClick={() => setQuoteOpen(true)} />

      {quoteOpen && <QuoteModal circuit={circuit} onClose={() => setQuoteOpen(false)} />}
    </>
  );
}

/**
 * Public page of one circuit.
 * Route: /circuits/:slug
 */
export default function CircuitDetailPage() {
  const { slug = '' } = useParams();
  return <CircuitView key={slug} slug={slug} />;
}
