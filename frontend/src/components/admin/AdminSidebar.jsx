import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';

/* Lightweight inline icons (no extra dependency needed) */
function Icon({ children, className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  overview: (
    <Icon>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </Icon>
  ),
  inquiries: (
    <Icon>
      <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" />
    </Icon>
  ),
  circuits: (
    <Icon>
      <path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4z" />
      <path d="M9 4v13M15 7v13" />
    </Icon>
  ),
  media: (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m21 16-5-5-9 9" />
    </Icon>
  ),
  reviews: (
    <Icon>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />
    </Icon>
  ),
  admins: (
    <Icon>
      <path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6l-8-3z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  ),
  logout: (
    <Icon>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 17l-5-5 5-5M5 12h11" />
    </Icon>
  ),
  menu: (
    <Icon className="h-6 w-6">
      <path d="M4 7h16M4 12h10M4 17h16" />
    </Icon>
  ),
  close: (
    <Icon>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  ),
  compass: (
    <Icon className="h-6 w-6">
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2z" />
    </Icon>
  ),
};

// "Rado Andria" -> "RA"
function getInitials(name) {
  const letters = String(name ?? '')
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]);
  return letters.join('').toUpperCase() || 'A';
}

const MENU_ITEMS = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'inquiries', label: 'Demandes' },
  { id: 'circuits', label: 'Circuits' },
  { id: 'media', label: 'Médias' },
  { id: 'reviews', label: 'Avis' },
  { id: 'admins', label: 'Administrateurs' },
];

/**
 * Props:
 *  - activeSection: string
 *  - onSelectSection: (id) => void
 *  - badges: optional object, e.g. { inquiries: 3 }
 *
 * Parent layout:
 *   <div className="min-h-screen bg-slate-50 lg:flex">
 *     <AdminSidebar ... />
 *     <main className="min-w-0 flex-1 p-4 pt-20 sm:p-6 sm:pt-20 lg:p-8">...</main>
 *   </div>
 */
export default function AdminSidebar({ activeSection, onSelectSection, badges = {} }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [me, setMe] = useState(null); // { username, email } of the logged-in administrator

  // Close drawer on Escape + lock body scroll while open on small screens
  useEffect(() => {
    if (!open) return undefined;

    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Who is logged in (the card above "Déconnexion"). If it fails, the card keeps its generic text.
  useEffect(() => {
    let cancelled = false;

    async function loadMe() {
      try {
        const data = await apiRequest('/auth/me', 'GET');
        if (!cancelled && data?.admin) setMe(data.admin);
      } catch {
        // not important: the generic text stays
      }
    }

    loadMe();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-close drawer if the viewport grows to desktop size
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handler = (e) => e.matches && setOpen(false);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiRequest('/auth/logout', 'POST');
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
      setLoggingOut(false);
    }
  }

  function handleSelect(id) {
    onSelectSection(id);
    setOpen(false);
  }

  return (
    <>
      {/* Small screens: sidebar is fully hidden; only this button is visible */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ouvrir le menu"
        aria-expanded={open}
        aria-controls="admin-sidebar"
        className={`fixed left-4 top-4 z-30 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/30 ring-1 ring-white/10 transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 lg:hidden ${
          open ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {ICONS.menu}
      </button>

      {/* Backdrop (small screens only) */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Sidebar: hidden off-screen on small screens, sticky column on desktop */}
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] transform flex-col justify-between overflow-y-auto bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-5 text-slate-200 shadow-2xl ring-1 ring-white/5 transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-64 lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-8">
          {/* Brand */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/30">
                {ICONS.compass}
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
                  Malaso Voyageurs
                </span>
                <h2 className="text-base font-bold leading-tight text-white">
                  Tableau de bord
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le menu"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 lg:hidden"
            >
              {ICONS.close}
            </button>
          </div>

          {/* Navigation */}
          <nav aria-label="Navigation principale" className="space-y-1">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              Menu
            </p>

            {MENU_ITEMS.map((item) => {
              const active = activeSection === item.id;
              const badge = badges[item.id];

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-white ring-1 ring-emerald-400/30'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {active && (
                    <span className="absolute -left-5 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
                  )}
                  <span
                    className={`transition ${
                      active ? 'text-emerald-400' : 'text-slate-500 group-hover:text-emerald-300'
                    }`}
                  >
                    {ICONS[item.id]}
                  </span>
                  <span className="flex-1 truncate">{item.label}</span>
                  {badge > 0 && (
                    <span
                      className={`min-w-[1.35rem] rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold leading-none ${
                        active ? 'bg-emerald-400 text-slate-950' : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer */}
        <div className="mt-8 space-y-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => handleSelect('admins')}
            title="Mon compte"
            className="flex w-full min-w-0 items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5 text-left ring-1 ring-white/5 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-400 text-sm font-bold text-slate-950">
              {me ? getInitials(me.username) : 'A'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{me?.username || 'Administrateur'}</p>
              <p className="truncate text-xs text-slate-500">{me?.email || 'Espace de gestion'}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ICONS.logout}
            {loggingOut ? 'Déconnexion…' : 'Déconnexion'}
          </button>
        </div>
      </aside>
    </>
  );
}
