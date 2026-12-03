import { useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo-malaso.jpeg';

const NAV_LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/circuits', label: 'Circuits' },
  { to: '/galerie', label: 'Galerie' },
  { to: '/a-propos-contact', label: 'À propos & Contact' },
  { to: '/faqs', label: 'FAQs' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#FBF7EF]/95 backdrop-blur border-b border-amber-900/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-3 min-w-0"
        >
          <img
            src={logo}
            alt="Logo Malaso Voyageur"
            className="h-12 w-12 sm:h-14 sm:w-14 rounded-full object-cover border border-amber-900/20 shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <span className="block text-base sm:text-lg font-bold tracking-wide text-[#4A2C18] truncate">
              MALASO VOYAGEUR
            </span>
            <span className="hidden sm:block text-xs text-[#7C5A3C] truncate">
              Explorez notre île, guidés par ceux qui y vivent
            </span>
          </div>
        </Link>

        {/* Navigation bureau + bouton Découvrir unique */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A2C18]">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="hover:text-[#C87D28] transition"
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/circuits"
            className="px-4 py-2 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-medium hover:bg-[#6B3F22] transition duration-300"
          >
            Découvrir
          </Link>
        </nav>

        {/* Bouton menu mobile */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Ouvrir le menu de navigation"
          className="md:hidden p-2.5 rounded-lg border border-amber-900/20 text-[#4A2C18] hover:bg-amber-900/10 transition shrink-0"
        >
          {menuOpen ? (
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          )}
        </button>
      </div>

      {/* Menu déroulant mobile (liens + bouton Découvrir) */}
      {menuOpen && (
        <nav className="md:hidden bg-[#FBF7EF] border-t border-amber-900/15 px-6 py-4 space-y-3 text-sm font-medium text-[#4A2C18]">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className="block py-1.5 hover:text-[#C87D28] transition"
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/circuits"
            onClick={() => setMenuOpen(false)}
            className="block w-full text-center mt-2 px-4 py-2.5 rounded-full bg-[#4A2C18] text-[#FBF7EF] font-medium hover:bg-[#6B3F22] transition duration-300"
          >
            Découvrir
          </Link>
        </nav>
      )}
    </header>
  );
}