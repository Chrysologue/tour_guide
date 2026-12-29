import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';

const INQUIRIES_ENDPOINT = '/inquiries/admin/all?limit=5';
const REVIEWS_ENDPOINT = '/reviews/admin/all';
const CIRCUITS_ENDPOINT = '/circuits/admin/all';
const PENDING_REVIEWS_SHOWN = 3;

const INQUIRY_STATUS = {
  new: { label: 'Nouvelle', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  read: { label: 'Lue', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  replied: { label: 'Répondue', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  archived: { label: 'Archivée', className: 'bg-slate-50 text-slate-400 ring-slate-200' },
};

const INQUIRY_TYPE = {
  quote: { label: 'Devis', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
  contact: { label: 'Contact', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

// Loads one endpoint. Each block of the page has its own, so one failure never blanks the whole page.
function useEndpoint(path) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(path, 'GET');
        if (!cancelled) setState({ status: 'ready', data, error: '' });
      } catch (err) {
        if (!cancelled) setState({ status: 'error', data: null, error: err?.message || 'Chargement impossible.' });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [path, attempt]);

  function retry() {
    setState({ status: 'loading', data: null, error: '' });
    setAttempt((value) => value + 1);
  }

  return [state, setState, retry];
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
}

function Badge({ badge }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.className}`}>
      {badge.label}
    </span>
  );
}

function Skeleton({ className = '' }) {
  return <span className={`block animate-pulse rounded bg-slate-200 ${className}`} aria-hidden="true" />;
}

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

function StarIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
    </svg>
  );
}

// Small error box with a retry button, used inside a block
function BlockError({ message, onRetry }) {
  return (
    <div role="alert" className="rounded-xl bg-rose-50 p-4 text-center ring-1 ring-rose-200">
      <p className="text-sm font-medium text-rose-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
      >
        Réessayer
      </button>
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function LinkButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      {children}
      <ArrowIcon />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* "À traiter" cards                                                   */
/* ------------------------------------------------------------------ */

function TodoCard({ title, loading, failed, count, doneText, helper, onClick }) {
  const hasWork = !loading && !failed && count > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex flex-col rounded-2xl bg-white p-5 text-left shadow-sm ring-1 transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
        hasWork ? 'ring-amber-200 hover:ring-amber-300' : 'ring-slate-200 hover:ring-slate-300'
      }`}
    >
      <span className="text-sm font-medium text-slate-500">{title}</span>

      {loading ? (
        <Skeleton className="mt-3 h-9 w-16" />
      ) : failed ? (
        <span className="mt-2 text-3xl font-bold text-slate-300">—</span>
      ) : (
        <span className={`mt-2 text-4xl font-bold ${hasWork ? 'text-amber-600' : 'text-emerald-600'}`}>{count}</span>
      )}

      <span className="mt-1 min-h-[2.5rem] text-sm text-slate-500">
        {loading ? '' : failed ? 'Indisponible pour le moment.' : hasWork ? helper : doneText}
      </span>

      <span className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-600 group-hover:text-emerald-700">
        {hasWork ? 'Traiter' : 'Ouvrir'}
        <ArrowIcon />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

function StatTile({ label, loading, failed, value, hint }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-20" />
      ) : (
        <p className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          {failed ? <span className="text-slate-300">—</span> : value}
        </p>
      )}
      {hint && !loading && !failed && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

/**
 * Dashboard "Vue d'ensemble": what needs attention, key numbers, the latest requests
 * and the reviews waiting for approval.
 *
 * Props:
 *  - onNavigate: (sectionId: string) => void   (opens another dashboard section)
 */
export default function OverviewSection({ onNavigate = () => {} }) {
  const [inquiries, , retryInquiries] = useEndpoint(INQUIRIES_ENDPOINT);
  const [reviews, setReviews, retryReviews] = useEndpoint(REVIEWS_ENDPOINT);
  const [circuits, , retryCircuits] = useEndpoint(CIRCUITS_ENDPOINT);

  const [busyId, setBusyId] = useState(null);
  const [reviewError, setReviewError] = useState('');

  // "mardi 29 décembre 2026" -> "Mardi 29 décembre 2026"
  const today = useMemo(() => {
    const text = new Date().toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return text.charAt(0).toUpperCase() + text.slice(1);
  }, []);

  /* ---- numbers taken from the three lists ---- */
  const inquiryCounts = inquiries.data?.counts ?? {};
  const newInquiries = inquiryCounts.new ?? 0;
  const totalInquiries = Object.values(inquiryCounts).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const latestInquiries = inquiries.data?.inquiries ?? [];

  const reviewList = Array.isArray(reviews.data) ? reviews.data : [];
  const pendingReviews = reviewList.filter((review) => review.status === 'pending');
  const approvedReviews = reviewList.filter((review) => review.status === 'approved');
  const averageRating = approvedReviews.length
    ? approvedReviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) / approvedReviews.length
    : null;

  const circuitList = Array.isArray(circuits.data) ? circuits.data : [];
  const publishedCircuits = circuitList.filter((circuit) => circuit.isPublished);
  const draftCircuits = circuitList.filter((circuit) => !circuit.isPublished);
  const featuredCircuits = publishedCircuits.filter((circuit) => circuit.isFeatured);

  /* ---- approve / refuse a review right from this page ---- */
  async function moderate(review, status) {
    if (busyId) return;
    setBusyId(review._id);
    setReviewError('');

    try {
      await apiRequest(`/reviews/${review._id}`, 'PUT', { status });
      setReviews((current) => ({
        ...current,
        data: current.data.map((item) => (item._id === review._id ? { ...item, status } : item)),
      }));
      // Lets the dashboard menu refresh its counters
      window.dispatchEvent(new Event('focus'));
    } catch (err) {
      setReviewError(err?.message || 'La modification a échoué. Veuillez réessayer.');
    } finally {
      setBusyId(null);
    }
  }

  const inquiriesLoading = inquiries.status === 'loading';
  const reviewsLoading = reviews.status === 'loading';
  const circuitsLoading = circuits.status === 'loading';

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Bonjour</h2>
        <p className="mt-1 text-sm text-slate-500">{today}</p>
      </div>

      {/* À traiter */}
      <section aria-labelledby="todo-title" className="space-y-3">
        <h2 id="todo-title" className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          À traiter
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TodoCard
            title="Nouvelles demandes"
            loading={inquiriesLoading}
            failed={inquiries.status === 'error'}
            count={newInquiries}
            helper={newInquiries > 1 ? 'Des voyageurs attendent votre réponse.' : 'Un voyageur attend votre réponse.'}
            doneText="Tout est à jour."
            onClick={() => onNavigate('inquiries')}
          />
          <TodoCard
            title="Avis en attente"
            loading={reviewsLoading}
            failed={reviews.status === 'error'}
            count={pendingReviews.length}
            helper="À approuver avant d’apparaître sur le site."
            doneText="Aucun avis à valider."
            onClick={() => onNavigate('reviews')}
          />
          <TodoCard
            title="Circuits en brouillon"
            loading={circuitsLoading}
            failed={circuits.status === 'error'}
            count={draftCircuits.length}
            helper={
              draftCircuits.length === 1
                ? `« ${draftCircuits[0].title} » n’est pas encore publié.`
                : 'Ces circuits ne sont pas encore visibles sur le site.'
            }
            doneText="Tous vos circuits sont publiés."
            onClick={() => onNavigate('circuits')}
          />
        </div>
      </section>

      {/* Numbers */}
      <section aria-labelledby="numbers-title" className="space-y-3">
        <h2 id="numbers-title" className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          En chiffres
        </h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile
            label="Circuits publiés"
            loading={circuitsLoading}
            failed={circuits.status === 'error'}
            value={publishedCircuits.length}
            hint={featuredCircuits.length > 0 ? `dont ${featuredCircuits.length} à la une` : undefined}
          />
          <StatTile
            label="Demandes reçues"
            loading={inquiriesLoading}
            failed={inquiries.status === 'error'}
            value={totalInquiries}
            hint="depuis le début"
          />
          <StatTile
            label="Avis publiés"
            loading={reviewsLoading}
            failed={reviews.status === 'error'}
            value={approvedReviews.length}
          />
          <StatTile
            label="Note moyenne"
            loading={reviewsLoading}
            failed={reviews.status === 'error'}
            value={
              averageRating === null ? (
                <span className="text-slate-300">—</span>
              ) : (
                <>
                  {averageRating.toFixed(1).replace('.', ',')}
                  <span className="text-base font-semibold text-slate-400">/ 5</span>
                  <StarIcon className="h-5 w-5 text-amber-400" />
                </>
              )
            }
            hint={averageRating === null ? 'Aucun avis publié' : undefined}
          />
        </div>
      </section>

      {/* Latest requests + reviews waiting */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Dernières demandes"
          action={<LinkButton onClick={() => onNavigate('inquiries')}>Tout voir</LinkButton>}
        >
          {inquiriesLoading && (
            <ul className="space-y-3" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <li key={index} className="space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-3/4" />
                </li>
              ))}
            </ul>
          )}

          {inquiries.status === 'error' && <BlockError message={inquiries.error} onRetry={retryInquiries} />}

          {inquiries.status === 'ready' && latestInquiries.length === 0 && (
            <p className="rounded-xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              Aucune demande pour le moment. Les demandes de devis et les messages de contact apparaîtront ici.
            </p>
          )}

          {inquiries.status === 'ready' && latestInquiries.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {latestInquiries.map((inquiry) => {
                const isNew = inquiry.status === 'new';
                return (
                  <li key={inquiry._id}>
                    <button
                      type="button"
                      onClick={() => onNavigate('inquiries')}
                      className="flex w-full items-start gap-3 rounded-lg px-1 py-3 text-left transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <span className="mt-2 flex h-2 w-2 shrink-0" aria-hidden="true">
                        {isNew && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                      </span>
                      <span className="block min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className={`truncate text-sm text-slate-900 ${isNew ? 'font-bold' : 'font-semibold'}`}>
                            {inquiry.name}
                          </span>
                          <time dateTime={inquiry.createdAt} className="shrink-0 text-xs text-slate-400">
                            {formatDate(inquiry.createdAt)}
                          </time>
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-slate-500">
                          {inquiry.circuitTitle || inquiry.subject}
                        </span>
                        <span className="mt-1.5 flex flex-wrap gap-2">
                          <Badge badge={INQUIRY_TYPE[inquiry.type] ?? INQUIRY_TYPE.contact} />
                          <Badge badge={INQUIRY_STATUS[inquiry.status] ?? INQUIRY_STATUS.read} />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Avis à valider" action={<LinkButton onClick={() => onNavigate('reviews')}>Tout voir</LinkButton>}>
          {reviewsLoading && (
            <ul className="space-y-4" aria-hidden="true">
              {Array.from({ length: 2 }).map((_, index) => (
                <li key={index} className="space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </li>
              ))}
            </ul>
          )}

          {reviews.status === 'error' && <BlockError message={reviews.error} onRetry={retryReviews} />}

          {reviews.status === 'ready' && pendingReviews.length === 0 && (
            <p className="rounded-xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              Aucun avis en attente. Les nouveaux avis de vos voyageurs apparaîtront ici.
            </p>
          )}

          {reviews.status === 'ready' && pendingReviews.length > 0 && (
            <>
              {reviewError && (
                <p
                  role="alert"
                  className="mb-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200"
                >
                  {reviewError}
                </p>
              )}

              <ul className="space-y-4">
                {pendingReviews.slice(0, PENDING_REVIEWS_SHOWN).map((review) => (
                  <li key={review._id} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="min-w-0 truncate text-sm font-semibold text-slate-900">{review.customerName}</p>
                      <span
                        className="flex items-center gap-0.5"
                        role="img"
                        aria-label={`Note : ${review.rating} sur 5`}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <StarIcon
                            key={n}
                            className={`h-4 w-4 ${n <= review.rating ? 'text-amber-400' : 'text-slate-200'}`}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">
                      {review.comment}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => moderate(review, 'approved')}
                        disabled={busyId !== null}
                        className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Approuver
                      </button>
                      <button
                        type="button"
                        onClick={() => moderate(review, 'rejected')}
                        disabled={busyId !== null}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Refuser
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {pendingReviews.length > PENDING_REVIEWS_SHOWN && (
                <p className="mt-3 text-center text-xs text-slate-400">
                  Et {pendingReviews.length - PENDING_REVIEWS_SHOWN} autre
                  {pendingReviews.length - PENDING_REVIEWS_SHOWN > 1 ? 's' : ''} en attente.
                </p>
              )}
            </>
          )}
        </Panel>
      </div>

      {/* Shortcuts */}
      <section aria-labelledby="shortcuts-title" className="space-y-3">
        <h2 id="shortcuts-title" className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Raccourcis
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('circuits')}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Gérer les circuits
          </button>
          <button
            type="button"
            onClick={() => onNavigate('media')}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Ajouter des médias
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Voir le site ↗
          </a>
        </div>
      </section>

      {/* Failed circuits retry (the numbers above show "—") */}
      {circuits.status === 'error' && <BlockError message={`Circuits : ${circuits.error}`} onRetry={retryCircuits} />}
    </div>
  );
}
