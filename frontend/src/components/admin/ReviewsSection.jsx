import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import { Modal } from './AdminUi';

const ENDPOINT = '/reviews';
const FEATURED_MAX = 3; // places on the home page (the server enforces the same limit)

const FILTERS = [
  { id: 'pending', label: 'En attente' },
  { id: 'approved', label: 'Approuvés' },
  { id: 'rejected', label: 'Refusés' },
  { id: 'all', label: 'Tous' },
];

const STATUS_BADGE = {
  pending: { label: 'En attente', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  approved: { label: 'Publié', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  rejected: { label: 'Refusé', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
};

const EMPTY_TEXT = {
  pending: 'Aucun avis en attente. Les nouveaux avis envoyés par vos visiteurs apparaîtront ici.',
  approved: 'Aucun avis publié pour le moment.',
  rejected: 'Aucun avis refusé.',
  all: 'Aucun avis pour le moment.',
};

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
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

function Stars({ rating }) {
  const value = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`Note : ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 24 24"
          className={`h-4 w-4 ${n <= value ? 'text-amber-400' : 'text-slate-200'}`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
        </svg>
      ))}
    </span>
  );
}

const BUTTON = 'rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60';

/* ------------------------------------------------------------------ */
/* One review                                                          */
/* ------------------------------------------------------------------ */

function ReviewCard({ review, busy, featuredFull, onStatus, onFeature, onDelete }) {
  const badge = STATUS_BADGE[review.status] ?? STATUS_BADGE.pending;
  const isPending = review.status === 'pending';
  const isFeatured = review.status === 'approved' && Boolean(review.isFeatured);

  return (
    <li
      className={`rounded-2xl bg-white p-4 shadow-sm ring-1 sm:p-5 ${isPending ? 'ring-amber-200' : 'ring-slate-200'}`}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600"
          aria-hidden="true"
        >
          {getInitials(review.customerName)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="min-w-0 truncate text-sm font-semibold text-slate-900">{review.customerName}</p>
            <span className="flex flex-wrap items-center gap-1.5">
              {isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden="true">
                    <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
                  </svg>
                  À l’accueil
                </span>
              )}
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.className}`}>
                {badge.label}
              </span>
            </span>
          </div>

          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-400">
            <a href={`mailto:${review.email}`} className="min-w-0 truncate hover:text-slate-600 hover:underline">
              {review.email}
            </a>
            {review.createdAt && <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <Stars rating={review.rating} />
        <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{review.comment}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {review.status !== 'approved' && (
          <button
            type="button"
            onClick={() => onStatus(review, 'approved')}
            disabled={busy}
            className={`${BUTTON} bg-emerald-600 text-white shadow-sm hover:bg-emerald-700`}
          >
            Approuver
          </button>
        )}

        {review.status === 'pending' && (
          <button
            type="button"
            onClick={() => onStatus(review, 'rejected')}
            disabled={busy}
            className={`${BUTTON} border border-slate-200 text-slate-600 hover:bg-slate-50`}
          >
            Refuser
          </button>
        )}

        {review.status === 'approved' &&
          (isFeatured ? (
            <button
              type="button"
              onClick={() => onFeature(review, false)}
              disabled={busy}
              className={`${BUTTON} border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100`}
            >
              Retirer de l’accueil
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onFeature(review, true)}
              disabled={busy || featuredFull}
              title={featuredFull ? `Déjà ${FEATURED_MAX} avis à l’accueil : retirez-en un d’abord.` : undefined}
              className={`${BUTTON} border border-amber-300 text-amber-800 hover:bg-amber-50`}
            >
              Mettre en avant
            </button>
          ))}

        {review.status === 'approved' && (
          <button
            type="button"
            onClick={() => onStatus(review, 'rejected')}
            disabled={busy}
            className={`${BUTTON} border border-slate-200 text-slate-600 hover:bg-slate-50`}
          >
            Retirer du site
          </button>
        )}

        <button
          type="button"
          onClick={() => onDelete(review)}
          disabled={busy}
          className={`${BUTTON} border border-rose-200 text-rose-600 hover:bg-rose-50 sm:ml-auto`}
        >
          Supprimer
        </button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* The section                                                         */
/* ------------------------------------------------------------------ */

/**
 * Dashboard section "Avis": approve, refuse or delete the reviews sent by visitors.
 * Only approved reviews are shown on the public site.
 *
 * Props:
 *  - search: optional text from the header search bar
 */
export default function ReviewsSection({ search = '' }) {
  const [state, setState] = useState({ status: 'loading', reviews: [], error: '' });
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('pending');
  const [busyId, setBusyId] = useState(null); // review being changed
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(`${ENDPOINT}/admin/all`, 'GET');
        if (!cancelled) setState({ status: 'ready', reviews: Array.isArray(data) ? data : [], error: '' });
      } catch (err) {
        if (!cancelled) {
          setState({ status: 'error', reviews: [], error: err?.message || 'Impossible de charger les avis.' });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retry() {
    setState({ status: 'loading', reviews: [], error: '' });
    setAttempt((value) => value + 1);
  }

  const { reviews } = state;

  const counts = useMemo(() => {
    const result = { pending: 0, approved: 0, rejected: 0, all: reviews.length };
    for (const review of reviews) {
      if (review.status in result) result[review.status] += 1;
    }
    return result;
  }, [reviews]);

  const featuredCount = useMemo(
    () => reviews.filter((review) => review.status === 'approved' && review.isFeatured).length,
    [reviews],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((review) => {
      if (filter !== 'all' && review.status !== filter) return false;
      if (!q) return true;
      return [review.customerName, review.email, review.comment].some((field) =>
        String(field ?? '')
          .toLowerCase()
          .includes(q),
      );
    });
  }, [reviews, filter, search]);

  // Sends a change ({ status } and/or { isFeatured }) and updates the list with the answer
  async function updateReview(review, patch, successText) {
    if (busyId) return;
    setBusyId(review._id);
    setNotice('');
    setActionError('');

    try {
      const data = await apiRequest(`${ENDPOINT}/${review._id}`, 'PUT', patch);
      const saved = data?.review;

      setState((current) => ({
        ...current,
        reviews: current.reviews.map((item) => {
          if (item._id !== review._id) return item;
          const status = saved?.status ?? patch.status ?? item.status;
          // A review that is not approved can never stay on the home page
          const isFeatured =
            status === 'approved' ? Boolean(saved?.isFeatured ?? patch.isFeatured ?? item.isFeatured) : false;
          return { ...item, status, isFeatured };
        }),
      }));
      setNotice(successText);
      // Lets the dashboard menu refresh its counters
      window.dispatchEvent(new Event('focus'));
    } catch (err) {
      setActionError(err?.message || 'La modification a échoué. Veuillez réessayer.');
    } finally {
      setBusyId(null);
    }
  }

  function changeStatus(review, next) {
    const leavesHome = next !== 'approved' && review.isFeatured;
    const text =
      next === 'approved'
        ? `L’avis de ${review.customerName} est approuvé : il est maintenant visible sur le site.`
        : `L’avis de ${review.customerName} est refusé : il n’apparaît plus sur le site${
            leavesHome ? ' ni à l’accueil' : ''
          }.`;
    return updateReview(review, { status: next }, text);
  }

  function changeFeatured(review, next) {
    const text = next
      ? `L’avis de ${review.customerName} est maintenant mis en avant sur la page d’accueil.`
      : `L’avis de ${review.customerName} n’est plus affiché sur la page d’accueil.`;
    return updateReview(review, { isFeatured: next }, text);
  }

  function closeDelete() {
    if (deleting) return;
    setToDelete(null);
    setDeleteError('');
  }

  async function confirmDelete() {
    if (!toDelete || deleting) return;
    setDeleting(true);
    setDeleteError('');

    try {
      await apiRequest(`${ENDPOINT}/${toDelete._id}`, 'DELETE');
      const removed = toDelete;
      setState((current) => ({ ...current, reviews: current.reviews.filter((item) => item._id !== removed._id) }));
      setNotice(`L’avis de ${removed.customerName} est supprimé.`);
      window.dispatchEvent(new Event('focus'));
      setActionError('');
      setToDelete(null);
    } catch (err) {
      setDeleteError(err?.message || 'La suppression a échoué. Veuillez réessayer.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-6">
      {/* Tabs */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          const showCount = state.status === 'ready';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              aria-pressed={active}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? 'bg-slate-900 text-white shadow'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {item.label}
              {showCount && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active
                      ? 'bg-white/20 text-white'
                      : item.id === 'pending' && counts.pending > 0
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {counts[item.id]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {state.status === 'ready' && (
        <p className="flex items-start gap-2 rounded-xl bg-white px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
          <svg
            viewBox="0 0 24 24"
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
          </svg>
          <span>
            <strong className="font-semibold text-slate-800">
              À l’accueil : {featuredCount} / {FEATURED_MAX}
            </strong>{' '}
            {featuredCount === 0
              ? '— aucun avis n’est affiché sur la page d’accueil. Utilisez « Mettre en avant » sur un avis approuvé pour le choisir.'
              : '— ces avis sont affichés sur la page d’accueil. Tous les avis approuvés restent sur la page « Avis ».'}
          </span>
        </p>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="shrink-0 text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="shrink-0 text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {state.status === 'loading' && (
        <ul className="space-y-3" role="status" aria-label="Chargement des avis">
          {Array.from({ length: 4 }).map((_, index) => (
            <li key={index} className="animate-pulse space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-3 w-24 rounded bg-slate-100" />
              <div className="h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-2/3 rounded bg-slate-100" />
            </li>
          ))}
        </ul>
      )}

      {state.status === 'error' && (
        <div role="alert" className="rounded-2xl bg-rose-50 p-6 text-center ring-1 ring-rose-200">
          <p className="text-sm font-medium text-rose-700">{state.error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Réessayer
          </button>
        </div>
      )}

      {state.status === 'ready' && visible.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {search.trim() !== '' ? 'Aucun avis ne correspond à votre recherche.' : EMPTY_TEXT[filter]}
          </p>
        </div>
      )}

      {state.status === 'ready' && visible.length > 0 && (
        <ul className="space-y-3">
          {visible.map((review) => (
            <ReviewCard
              key={review._id}
              review={review}
              busy={busyId !== null}
              featuredFull={featuredCount >= FEATURED_MAX}
              onStatus={changeStatus}
              onFeature={changeFeatured}
              onDelete={setToDelete}
            />
          ))}
        </ul>
      )}

      {toDelete && (
        <Modal title="Supprimer cet avis ?" onClose={closeDelete} busy={deleting}>
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <p className="truncate text-sm font-semibold text-slate-900">{toDelete.customerName}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{toDelete.comment}</p>
            </div>

            <p className="text-sm text-slate-600">
              L’avis sera supprimé définitivement et disparaîtra du site. Cette action est irréversible. Pour simplement
              le retirer du site, utilisez plutôt « Refuser ».
            </p>

            {deleteError && (
              <p
                role="alert"
                className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200"
              >
                {deleteError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDelete}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? 'Suppression…' : 'Supprimer l’avis'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
