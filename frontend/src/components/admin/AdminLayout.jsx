import { useCallback, useEffect, useRef, useState } from 'react';
import AdminSidebar from './AdminSidebar';
import { apiRequest } from '../../api/client';
import logo from '../../assets/logo-malaso.jpeg';

// Backend endpoint returning the number of new/unread inquiries.
// Accepts a plain number or an object like { count }, { unread }, { total }.
const INQUIRY_COUNT_ENDPOINT = '/inquiries/unread-count';
// Backend endpoint returning the number of reviews waiting for approval ({ count })
const REVIEW_COUNT_ENDPOINT = '/reviews/admin/pending-count';
const POLL_INTERVAL_MS = 60_000;

const SECTION_TITLES = {
  overview: {
    title: "Vue d'ensemble",
    description: 'Bienvenue dans votre espace de gestion.',
  },
  inquiries: {
    title: 'Demandes',
    description: 'Gérez les demandes de vos voyageurs.',
  },
  circuits: {
    title: 'Circuits',
    description: 'Gérez vos destinations et offres touristiques.',
  },
  media: {
    title: 'Médias',
    description: 'Organisez les photos et vidéos de vos circuits.',
  },
  reviews: {
    title: 'Avis clients',
    description: 'Consultez et gérez les avis de vos voyageurs.',
  },
  admins: {
    title: 'Administrateurs',
    description: 'Gérez les accès à votre espace administration.',
  },
};

function extractCount(data) {
  if (typeof data === 'number') return data;
  if (!data || typeof data !== 'object') return 0;
  const value = data.count ?? data.unread ?? data.total ?? data.data?.count ?? 0;
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

const iconButton =
  'relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400';

/**
 * Props:
 *  - children
 *  - onSearch: optional (query: string) => void, called on submit and as the user types
 */
export default function AdminLayout({ children, onSearch }) {
  const [activeSection, setActiveSection] = useState('overview');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [inquiryCount, setInquiryCount] = useState(0);
  const [pendingReviewCount, setPendingReviewCount] = useState(0);
  const searchInputRef = useRef(null);
  const onSearchRef = useRef(onSearch);

  const currentSection = SECTION_TITLES[activeSection];

  /* ---------- Notifications (inquiries count from backend) ---------- */
  // Loads on mount, then refreshes on an interval, on window focus, and
  // whenever the admin switches section. State is only set after the request
  // resolves (never synchronously in the effect body).
  useEffect(() => {
    let cancelled = false;

    async function loadCounts() {
      try {
        const data = await apiRequest(INQUIRY_COUNT_ENDPOINT, 'GET');
        if (!cancelled) setInquiryCount(extractCount(data));
      } catch (error) {
        console.error('Failed to load inquiry count:', error);
      }

      try {
        const data = await apiRequest(REVIEW_COUNT_ENDPOINT, 'GET');
        if (!cancelled) setPendingReviewCount(extractCount(data));
      } catch (error) {
        console.error('Failed to load pending review count:', error);
      }
    }

    loadCounts();
    const interval = setInterval(loadCounts, POLL_INTERVAL_MS);
    window.addEventListener('focus', loadCounts);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('focus', loadCounts);
    };
  }, [activeSection]);

  /* ---------- Search ---------- */
  // Keep the latest onSearch in a ref so effects/callbacks don't depend on its identity
  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery('');
    onSearchRef.current?.('');
  }, []);

  useEffect(() => {
    if (!searchOpen) return undefined;

    searchInputRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && closeSearch();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [searchOpen, closeSearch]);

  function handleSearchChange(e) {
    setQuery(e.target.value);
    onSearch?.(e.target.value);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    onSearch?.(query.trim());
  }

  // Switching section clears the search so a term doesn't carry over
  function selectSection(id) {
    setActiveSection(id);
    if (searchOpen) {
      setSearchOpen(false);
      setQuery('');
      onSearch?.('');
    }
  }

  const badgeLabel = inquiryCount > 99 ? '99+' : inquiryCount;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Sidebar */}
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={selectSection}
        badges={{ inquiries: inquiryCount, reviews: pendingReviewCount }}
      />

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 pl-[4.5rem] pr-4 backdrop-blur-md sm:h-20 sm:pr-6 lg:px-10">
          {/* Logo + Section Information */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <img
              src={logo}
              alt="Malaso Voyageurs"
              className="h-10 w-10 shrink-0 rounded-lg object-contain sm:h-12 sm:w-12"
            />

            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                {currentSection.title}
              </h1>
              <p className="mt-0.5 hidden truncate text-xs text-slate-500 sm:block">
                {currentSection.description}
              </p>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Rechercher"
              className={iconButton}
            >
              <SearchIcon />
            </button>

            <button
              type="button"
              onClick={() => selectSection('inquiries')}
              aria-label={
                inquiryCount > 0
                  ? `${inquiryCount} nouvelle(s) demande(s)`
                  : 'Aucune nouvelle demande'
              }
              title="Nouvelles demandes"
              className={iconButton}
            >
              <BellIcon />
              {inquiryCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                  {badgeLabel}
                </span>
              )}
            </button>
          </div>

          {/* Search bar overlay (opens when the search icon is clicked) */}
          {searchOpen && (
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="absolute inset-0 z-10 flex items-center gap-3 bg-white px-4 sm:px-6 lg:px-10"
            >
              <div className="mx-auto flex w-full max-w-3xl items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-400/30">
                <span className="text-slate-400">
                  <SearchIcon />
                </span>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={handleSearchChange}
                  placeholder={`Rechercher dans ${currentSection.title.toLowerCase()}…`}
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={closeSearch}
                aria-label="Fermer la recherche"
                className={iconButton}
              >
                <CloseIcon />
              </button>
            </form>
          )}
        </header>

        {/* Page Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">
          <div className="mx-auto max-w-[1600px]">
            {typeof children === 'function'
              ? children({ activeSection, search: query, onNavigate: selectSection })
              : children}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 px-4 py-5 sm:px-6 lg:px-10">
          <p className="text-center text-xs text-slate-500 sm:text-left">
            © {new Date().getFullYear()} Malaso Voyageurs. Tous droits réservés.
          </p>
        </footer>
      </div>
    </div>
  );
}
