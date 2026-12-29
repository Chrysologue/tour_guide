import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import ReviewDialog from './ReviewDialog';

const HOW_MANY = 3;

function Stars({ rating }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`Note : ${rating} sur 5`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <svg
          key={value}
          viewBox="0 0 24 24"
          className={`h-5 w-5 ${value <= rating ? 'text-[#E0A024]' : 'text-[#4A2C18]/15'}`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
        </svg>
      ))}
    </div>
  );
}

// "Marie Dupont" -> "MD"
function getInitials(name) {
  const letters = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]);
  return letters.join('').toUpperCase() || '?';
}

// "2026-12-28T…" -> "décembre 2026"
function formatMonth(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

function ReviewCard({ review }) {
  const date = formatMonth(review.createdAt);

  return (
    <li className="flex h-full min-w-0 flex-col rounded-3xl border border-amber-900/10 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <Stars rating={review.rating} />
        <span className="select-none font-serif text-5xl leading-none text-[#C87D28]/30" aria-hidden="true">
          “
        </span>
      </div>

      <p className="mt-3 line-clamp-6 flex-1 leading-relaxed text-[#5C3D28]">{review.comment}</p>

      <div className="mt-6 flex items-center gap-3 border-t border-amber-900/10 pt-5">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FBF7EF] text-sm font-bold text-[#C87D28] ring-1 ring-amber-900/10"
          aria-hidden="true"
        >
          {getInitials(review.customerName)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold text-[#4A2C18]">{review.customerName}</p>
          {date && <p className="text-xs capitalize text-[#7C5A3C]">{date}</p>}
        </div>
      </div>
    </li>
  );
}

function ReviewCardSkeleton() {
  return (
    <li className="animate-pulse rounded-3xl border border-amber-900/10 bg-white p-6 sm:p-7" aria-hidden="true">
      <div className="h-5 w-28 rounded bg-[#EFE4D2]" />
      <div className="mt-5 space-y-2.5">
        <div className="h-4 w-full rounded bg-[#EFE4D2]" />
        <div className="h-4 w-11/12 rounded bg-[#EFE4D2]" />
        <div className="h-4 w-10/12 rounded bg-[#EFE4D2]" />
        <div className="h-4 w-8/12 rounded bg-[#EFE4D2]" />
      </div>
      <div className="mt-8 flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-[#EFE4D2]" />
        <div className="h-4 w-32 rounded bg-[#EFE4D2]" />
      </div>
    </li>
  );
}

/**
 * Home page section: the reviews chosen in the dashboard (or the latest approved ones), a link to all of them,
 * and a button that opens the "Laisser un avis" dialog.
 */
export default function ReviewsSection() {
  const [state, setState] = useState({ status: 'loading', reviews: [] });
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        // The reviews chosen in the dashboard ("Mettre en avant") come first
        let data = await apiRequest(`/reviews?featured=true&limit=${HOW_MANY}`, 'GET');
        let list = Array.isArray(data) ? data : [];

        // None chosen yet: show the newest approved reviews instead
        if (list.length === 0) {
          data = await apiRequest(`/reviews?limit=${HOW_MANY}`, 'GET');
          list = Array.isArray(data) ? data : [];
        }

        if (!cancelled) setState({ status: 'ready', reviews: list.slice(0, HOW_MANY) });
      } catch {
        if (!cancelled) setState({ status: 'error', reviews: [] });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const { status, reviews } = state;

  return (
    <section id="avis" className="border-t border-amber-900/10 bg-[#FBF7EF] py-16 text-[#3B2313] sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#C87D28]">Témoignages</span>
            <h2 className="mt-2 text-3xl font-bold text-[#4A2C18] sm:text-4xl">Ce que disent nos voyageurs</h2>
          </div>

          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-[#C87D28] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#C87D28]/25 transition hover:bg-[#b06b1e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2C18] focus-visible:ring-offset-2"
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
              <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
            </svg>
            Laisser un avis
          </button>
        </div>

        <div className="mt-10">
          {status === 'loading' && (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-3" aria-hidden="true">
              {Array.from({ length: HOW_MANY }, (_, index) => (
                <ReviewCardSkeleton key={index} />
              ))}
            </ul>
          )}

          {status === 'ready' && reviews.length > 0 && (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {reviews.map((review) => (
                <ReviewCard key={review._id} review={review} />
              ))}
            </ul>
          )}

          {status === 'ready' && reviews.length === 0 && (
            <div className="rounded-3xl border border-amber-900/10 bg-white px-6 py-12 text-center">
              <p className="font-semibold text-[#4A2C18]">Aucun avis publié pour l’instant.</p>
              <p className="mt-1 text-sm text-[#7C5A3C]">
                Soyez le premier à partager votre expérience avec Malaso Voyageur !
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="rounded-3xl border border-amber-900/10 bg-white px-6 py-12 text-center">
              <p className="font-semibold text-[#4A2C18]">Les avis ne peuvent pas être chargés pour le moment.</p>
              <p className="mt-1 text-sm text-[#7C5A3C]">
                Vous pouvez toutefois laisser le vôtre avec le bouton ci-dessus.
              </p>
            </div>
          )}
        </div>

        {status !== 'loading' && (
          <div className="mt-10 text-center">
            <Link
              to="/avis"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#4A2C18] px-7 py-3 text-sm font-semibold text-[#4A2C18] transition hover:bg-[#4A2C18] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
            >
              Voir tous les avis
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
            </Link>
          </div>
        )}
      </div>

      {dialogOpen && <ReviewDialog onClose={() => setDialogOpen(false)} />}
    </section>
  );
}
