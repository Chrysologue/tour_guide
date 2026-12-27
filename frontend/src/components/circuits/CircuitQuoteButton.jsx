import { useEffect, useState } from 'react';

const SHOW_AFTER = 480; // pixels scrolled before the button appears (about the height of the hero)

/**
 * Floating "Demander un devis" button, fixed at the bottom right of the screen.
 * It slides in once the visitor has scrolled past the top of the page,
 * so it does not cover the hero.
 *
 * Props:
 *  - onClick: () => void   Called when the button is pressed (opens the quote form)
 */
export default function CircuitQuoteButton({ onClick }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setVisible(window.scrollY > SHOW_AFTER);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      className={`fixed bottom-4 right-4 z-40 transition duration-300 sm:bottom-6 sm:right-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      }`}
      aria-hidden={!visible}
    >
      <button
        type="button"
        onClick={onClick}
        tabIndex={visible ? 0 : -1}
        className="inline-flex items-center gap-2 rounded-full bg-[#C87D28] px-5 py-3 text-sm font-semibold text-white shadow-xl shadow-[#4A2C18]/30 transition hover:bg-[#b06b1e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2C18] focus-visible:ring-offset-2 sm:px-6 sm:py-3.5 sm:text-base"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
        Demander un devis
      </button>
    </div>
  );
}
