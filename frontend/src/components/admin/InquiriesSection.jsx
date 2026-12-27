import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import usePagedResource from '../../hooks/usePagedResource';
import InquiryDetail from './InquiryDetail';

const ENDPOINT = '/inquiries/admin/all';
const PAGE_SIZE = 20;

const FILTERS = [
  { id: 'all', label: 'Toutes' },
  { id: 'new', label: 'Nouvelles' },
  { id: 'read', label: 'Lues' },
  { id: 'replied', label: 'Répondues' },
  { id: 'archived', label: 'Archivées' },
];

const STATUS_BADGE = {
  new: { label: 'Nouvelle', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  read: { label: 'Lue', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  replied: { label: 'Répondue', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  archived: { label: 'Archivée', className: 'bg-slate-50 text-slate-400 ring-slate-200' },
};

const TYPE_BADGE = {
  quote: { label: 'Devis', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
  contact: { label: 'Contact', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
};

// Reads the API answer: { inquiries, hasMore, counts, total }
function selectInquiries(data) {
  return {
    items: data?.inquiries ?? [],
    hasMore: Boolean(data?.hasMore),
    meta: { total: data?.total ?? 0 },
  };
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Badge({ badge }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.className}`}>
      {badge.label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* One row of the list                                                 */
/* ------------------------------------------------------------------ */

function InquiryRow({ inquiry, onOpen }) {
  const isNew = inquiry.status === 'new';
  const status = STATUS_BADGE[inquiry.status] ?? STATUS_BADGE.read;
  const type = TYPE_BADGE[inquiry.type] ?? TYPE_BADGE.contact;

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(inquiry._id)}
        className={`flex w-full gap-3 rounded-2xl bg-white p-4 text-left shadow-sm ring-1 transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:gap-4 sm:p-5 ${
          isNew ? 'ring-amber-200 hover:ring-amber-300' : 'ring-slate-200 hover:ring-slate-300'
        }`}
      >
        {/* Unread dot */}
        <span className="mt-2 flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          {isNew && <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />}
        </span>

        <span className="block min-w-0 flex-1 space-y-1.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="block min-w-0 truncate text-sm text-slate-900">
              <span className={isNew ? 'font-bold' : 'font-semibold'}>{inquiry.name}</span>
              <span className="ml-2 hidden text-xs text-slate-400 sm:inline">{inquiry.email}</span>
            </span>
            <time dateTime={inquiry.createdAt} className="shrink-0 text-xs text-slate-400">
              {formatDate(inquiry.createdAt)}
            </time>
          </span>

          <span className={`block truncate text-sm ${isNew ? 'font-semibold text-slate-800' : 'text-slate-700'}`}>
            {inquiry.subject}
          </span>

          {inquiry.preview && <span className="line-clamp-2 block text-sm text-slate-500">{inquiry.preview}</span>}

          <span className="flex flex-wrap items-center gap-2 pt-1">
            <Badge badge={type} />
            <Badge badge={status} />
            {inquiry.repliesCount > 0 && (
              <span className="text-xs text-slate-400">
                {inquiry.repliesCount} réponse{inquiry.repliesCount > 1 ? 's' : ''} envoyée
                {inquiry.repliesCount > 1 ? 's' : ''}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* The list for one status tab                                         */
/* ------------------------------------------------------------------ */

/**
 * Loads the requests of one tab, page by page. The parent gives it key={filter},
 * so choosing another tab starts a fresh list.
 */
function InquiryList({ status: filter, search, onOpen }) {
  const endpoint = filter === 'all' ? ENDPOINT : `${ENDPOINT}?status=${encodeURIComponent(filter)}`;

  const { status, items, hasMore, loadingMore, error, loadMoreError, loadMore, retry } = usePagedResource({
    endpoint,
    pageSize: PAGE_SIZE,
    select: selectInquiries,
  });

  // The header search box filters what is already loaded
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((inquiry) =>
      [inquiry.name, inquiry.email, inquiry.subject, inquiry.circuitTitle, inquiry.preview].some((field) =>
        String(field ?? '')
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [items, search]);

  if (status === 'loading') {
    return (
      <ul className="space-y-3" role="status" aria-label="Chargement des demandes">
        {Array.from({ length: 5 }).map((_, index) => (
          <li key={index} className="animate-pulse space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <div className="h-4 w-1/3 rounded bg-slate-200" />
            <div className="h-3 w-2/3 rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </li>
        ))}
      </ul>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="rounded-2xl bg-rose-50 p-6 text-center ring-1 ring-rose-200">
        <p className="text-sm font-medium text-rose-700">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (visible.length === 0) {
    const searching = search.trim() !== '' && items.length > 0;
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm font-semibold text-slate-700">
          {searching
            ? 'Aucune demande ne correspond à votre recherche.'
            : filter === 'all'
              ? 'Aucune demande pour le moment.'
              : 'Aucune demande dans cette catégorie.'}
        </p>
        {searching && hasMore && (
          <p className="mt-1 text-sm text-slate-500">
            La recherche porte sur les demandes déjà affichées. Chargez la suite pour chercher plus loin.
          </p>
        )}
        {!searching && filter === 'all' && (
          <p className="mt-1 text-sm text-slate-500">
            Les demandes de devis et les messages de contact apparaîtront ici.
          </p>
        )}
        {searching && hasMore && (
          <button
            type="button"
            onClick={loadMore}
            className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Charger la suite
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {visible.map((inquiry) => (
          <InquiryRow key={inquiry._id} inquiry={inquiry} onOpen={onOpen} />
        ))}
      </ul>

      <div className="flex flex-col items-center gap-3 pt-2">
        {loadMoreError && (
          <p role="alert" className="text-sm font-medium text-rose-700">
            {loadMoreError}
          </p>
        )}

        {hasMore && (
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingMore && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-500"
                aria-hidden="true"
              />
            )}
            {loadingMore ? 'Chargement…' : loadMoreError ? 'Réessayer' : 'Charger plus'}
          </button>
        )}

        {!hasMore && items.length > PAGE_SIZE && (
          <p className="text-xs text-slate-400">Toutes les demandes sont affichées.</p>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The section                                                         */
/* ------------------------------------------------------------------ */

/**
 * Dashboard section "Demandes": quote requests and contact messages.
 *
 * Props:
 *  - search: optional text from the header search bar (filters the requests already loaded)
 */
export default function InquiriesSection({ search = '' }) {
  const [filter, setFilter] = useState('all');
  const [counts, setCounts] = useState(null); // { new, read, replied, archived }
  const [openId, setOpenId] = useState(null); // request being read, or null for the list
  const [reloadKey, setReloadKey] = useState(0); // changes when the list must be loaded again
  const [notice, setNotice] = useState(''); // message shown above the list (for example after a deletion)

  // Number of requests per status, for the tabs (a tiny request: one item only)
  useEffect(() => {
    let cancelled = false;

    async function loadCounts() {
      try {
        const data = await apiRequest(`${ENDPOINT}?limit=1`, 'GET');
        if (!cancelled) setCounts(data?.counts ?? null);
      } catch {
        // The tabs simply show no numbers
      }
    }

    loadCounts();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Back to the list, reloaded because a request may have changed (for example marked as read)
  function closeDetail(message) {
    setNotice(typeof message === 'string' ? message : '');
    setOpenId(null);
    setReloadKey((key) => key + 1);
  }

  if (openId) {
    return <InquiryDetail key={openId} id={openId} onBack={closeDetail} />;
  }

  const countFor = (id) => {
    if (!counts) return null;
    if (id === 'all') return Object.values(counts).reduce((sum, n) => sum + n, 0);
    return counts[id] ?? 0;
  };

  return (
    <section className="space-y-6">
      {/* Tabs */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          const count = countFor(item.id);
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
              {count !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active
                      ? 'bg-white/20 text-white'
                      : item.id === 'new' && count > 0
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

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

      <InquiryList key={`${filter}-${reloadKey}`} status={filter} search={search} onOpen={setOpenId} />
    </section>
  );
}
