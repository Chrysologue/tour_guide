import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';

/**
 * Loads a paginated API resource page by page (for infinite scroll or "load more").
 *
 * The endpoint receives ?page=N&limit=M and must answer with the data that
 * `select` knows how to read.
 *
 * @param {object}   options
 * @param {string}   options.endpoint  API path, e.g. '/albums/public/list'. The hook loads the
 *                                     first page when it mounts, so to change the endpoint,
 *                                     remount the component with a different `key`.
 * @param {number}   options.pageSize  Items per page.
 * @param {function} options.select    (data) => ({ items: [], hasMore: boolean, meta?: any })
 *                                     Converts an API response into items for this page.
 *                                     Every item must have an `_id` (used to avoid duplicates).
 *
 * @returns {{
 *   status: 'loading' | 'ready' | 'error',
 *   items: any[],
 *   meta: any,
 *   hasMore: boolean,
 *   loadingMore: boolean,
 *   error: string,
 *   errorStatus: number | null,
 *   loadMoreError: string,
 *   loadMore: () => Promise<void>,
 *   retry: () => void,
 * }}
 */

function buildUrl(endpoint, page, pageSize) {
  const separator = endpoint.includes('?') ? '&' : '?';
  return `${endpoint}${separator}page=${page}&limit=${pageSize}`;
}

// Adds new items to the list, skipping any already present (pages can overlap
// if photos are added or removed while a visitor is scrolling).
function mergeUnique(current, incoming) {
  const seen = new Set(current.map((item) => item._id));
  return [...current, ...incoming.filter((item) => !seen.has(item._id))];
}

const INITIAL_STATE = {
  status: 'loading',
  items: [],
  meta: null,
  hasMore: false,
  loadingMore: false,
  error: '',
  errorStatus: null,
  loadMoreError: '',
};

export default function usePagedResource({ endpoint, pageSize, select }) {
  const [state, setState] = useState(INITIAL_STATE);
  const [attempt, setAttempt] = useState(0);

  // Refs hold values that must be read synchronously inside callbacks
  // without triggering a re-render or re-creating the callbacks.
  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const busyRef = useRef(false);
  const selectRef = useRef(select);

  // Always call the latest `select`, even if the caller passes a new function each render
  useEffect(() => {
    selectRef.current = select;
  });

  /* ---------- First page ---------- */
  useEffect(() => {
    let cancelled = false;

    async function loadFirstPage() {
      try {
        const data = await apiRequest(buildUrl(endpoint, 1, pageSize), 'GET');
        if (cancelled) return;

        const { items, hasMore, meta = null } = selectRef.current(data);

        pageRef.current = 1;
        hasMoreRef.current = hasMore;
        busyRef.current = false;

        setState({ ...INITIAL_STATE, status: 'ready', items, meta, hasMore });
      } catch (err) {
        if (cancelled) return;

        setState({
          ...INITIAL_STATE,
          status: 'error',
          error: err?.message || 'Une erreur est survenue. Veuillez réessayer.',
          errorStatus: err?.status ?? null,
        });
      }
    }

    loadFirstPage();

    return () => {
      cancelled = true;
    };
  }, [endpoint, pageSize, attempt]);

  /* ---------- Next pages ---------- */
  const loadMore = useCallback(async () => {
    // One request at a time, and nothing to do when the end is reached
    if (busyRef.current || !hasMoreRef.current) return;
    busyRef.current = true;

    setState((s) => ({ ...s, loadingMore: true, loadMoreError: '' }));

    const nextPage = pageRef.current + 1;

    try {
      const data = await apiRequest(buildUrl(endpoint, nextPage, pageSize), 'GET');
      const { items, hasMore, meta } = selectRef.current(data);

      pageRef.current = nextPage;
      hasMoreRef.current = hasMore;

      setState((s) => ({
        ...s,
        items: mergeUnique(s.items, items),
        meta: meta ?? s.meta,
        hasMore,
        loadingMore: false,
      }));
    } catch (err) {
      setState((s) => ({
        ...s,
        loadingMore: false,
        loadMoreError: err?.message || 'Impossible de charger la suite.',
      }));
    } finally {
      busyRef.current = false;
    }
  }, [endpoint, pageSize]);

  /* ---------- Retry after a failed first page ---------- */
  const retry = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading', error: '', errorStatus: null }));
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, loadMore, retry };
}
