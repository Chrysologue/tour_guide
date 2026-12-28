import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import FeaturedCircuit from './FeaturedCircuit';

const HOW_MANY = 5; // featured circuits shown in the slideshow
const SLIDE_DURATION_MS = 7000; // time before the next circuit appears

// Grey placeholder with the same shape as the big circuit block, shown while loading
function FeaturedSkeleton() {
  return (
    <div
      className="animate-pulse overflow-hidden rounded-3xl border border-amber-900/10 bg-[#FBF7EF]"
      aria-hidden="true"
    >
      <div className="h-72 bg-[#EFE4D2] sm:h-96" />
      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:p-10">
        <div className="space-y-3 lg:col-span-7">
          <div className="h-5 w-3/4 rounded bg-[#EFE4D2]" />
          <div className="h-4 w-full rounded bg-[#EFE4D2]" />
          <div className="h-4 w-11/12 rounded bg-[#EFE4D2]" />
          <div className="h-4 w-10/12 rounded bg-[#EFE4D2]" />
        </div>
        <div className="h-40 rounded-2xl bg-[#EFE4D2] lg:col-span-5" />
      </div>
    </div>
  );
}

// True when the visitor asked their device to reduce motion: then nothing moves by itself
function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Home page section: the circuits marked "À la une" in the dashboard, shown one at a time.
 * Every few seconds the next circuit fades in. The slideshow stops while the mouse is over the
 * circuit (or while a link inside it has the keyboard focus) and starts again when it leaves.
 * If no circuit is featured, the latest published circuits are shown instead.
 * The circuit with the lowest "Ordre d'affichage" comes first.
 */
export default function CircuitsSection() {
  const [state, setState] = useState({ status: 'loading', circuits: [] });
  const [attempt, setAttempt] = useState(0);
  const [current, setCurrent] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        let data = await apiRequest(`/circuits?featured=true&limit=${HOW_MANY}`, 'GET');
        let circuits = data?.circuits ?? [];

        // Nothing featured yet: show the latest published circuits
        if (circuits.length === 0) {
          data = await apiRequest(`/circuits?limit=${HOW_MANY}`, 'GET');
          circuits = data?.circuits ?? [];
        }

        if (!cancelled) setState({ status: 'ready', circuits });
      } catch {
        if (!cancelled) setState({ status: 'error', circuits: [] });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const circuits = state.circuits;
  const count = circuits.length;
  const paused = hovered || focused;

  // One timer per slide: it restarts after every change (automatic or by clicking a dot)
  // and after the pause ends, so each circuit gets its full time on screen.
  useEffect(() => {
    if (count < 2 || paused || prefersReducedMotion()) return undefined;

    const timer = window.setTimeout(() => {
      setCurrent((value) => (value + 1) % count);
    }, SLIDE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [current, count, paused]);

  function retry() {
    setState({ status: 'loading', circuits: [] });
    setAttempt((value) => value + 1);
  }

  // Only a real mouse pauses the slideshow (a tap on a phone must not freeze it for good)
  function handlePointerEnter(event) {
    if (event.pointerType === 'mouse') setHovered(true);
  }

  function handleBlur(event) {
    // Still inside the slideshow (for example from one link to another): keep the pause
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  }

  return (
    <section id="circuits" className="border-t border-amber-900/10 bg-white py-16 text-[#3B2313] sm:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C87D28]">
            {count > 1 ? 'Circuits à la une' : 'Circuit à la une'}
          </span>
          <h2 className="mt-2 text-3xl font-bold text-[#4A2C18] sm:text-4xl">Nos circuits à Madagascar</h2>
          <p className="mt-3 text-[#5C3D28]">
            Des itinéraires choisis avec soin, modulables selon vos envies et votre rythme.
          </p>
        </div>

        <div className="mt-10">
          {state.status === 'loading' && <FeaturedSkeleton />}

          {state.status === 'error' && (
            <div className="rounded-3xl border border-amber-900/10 bg-[#FBF7EF] px-6 py-12 text-center">
              <p className="font-semibold text-[#4A2C18]">Les circuits ne peuvent pas être chargés pour le moment.</p>
              <p className="mt-1 text-sm text-[#7C5A3C]">Vérifiez votre connexion puis réessayez.</p>
              <button
                type="button"
                onClick={retry}
                className="mt-5 rounded-full bg-[#4A2C18] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B2313] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
              >
                Réessayer
              </button>
            </div>
          )}

          {state.status === 'ready' && count === 0 && (
            <div className="rounded-3xl border border-amber-900/10 bg-[#FBF7EF] px-6 py-12 text-center">
              <p className="font-semibold text-[#4A2C18]">Nos circuits arrivent bientôt.</p>
              <p className="mt-1 text-sm text-[#7C5A3C]">
                Contactez-nous pour construire ensemble un voyage sur mesure.
              </p>
            </div>
          )}

          {state.status === 'ready' && count > 0 && (
            <div
              onPointerEnter={handlePointerEnter}
              onPointerLeave={() => setHovered(false)}
              onFocus={() => setFocused(true)}
              onBlur={handleBlur}
              aria-roledescription="carrousel"
              aria-label="Circuits à la une"
            >
              {/* All circuits sit in the same grid cell, so the block keeps one height
                  while the visible circuit changes with a soft fade */}
              <div className="grid">
                {circuits.map((circuit, index) => {
                  const isActive = index === current;
                  return (
                    <div
                      key={circuit.slug}
                      data-active={isActive}
                      aria-hidden={!isActive}
                      className={`col-start-1 row-start-1 transition-[opacity,visibility] duration-700 ${
                        isActive ? 'visible opacity-100' : 'invisible opacity-0'
                      }`}
                    >
                      <FeaturedCircuit circuit={circuit} />
                    </div>
                  );
                })}
              </div>

              {count > 1 && (
                <div className="mt-4 flex items-center justify-center" role="group" aria-label="Choisir un circuit">
                  {circuits.map((circuit, index) => {
                    const isActive = index === current;
                    return (
                      <button
                        key={circuit.slug}
                        type="button"
                        onClick={() => setCurrent(index)}
                        aria-label={`Circuit ${index + 1} sur ${count} : ${circuit.title}`}
                        aria-current={isActive}
                        className="group p-2 focus:outline-none"
                      >
                        <span
                          className={`block h-2.5 rounded-full transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-[#C87D28] group-focus-visible:ring-offset-2 ${
                            isActive ? 'w-8 bg-[#C87D28]' : 'w-2.5 bg-[#4A2C18]/25 group-hover:bg-[#4A2C18]/50'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {state.status === 'ready' && count > 0 && (
          <div className="mt-8 text-center">
            <Link
              to="/circuits"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#4A2C18] px-7 py-3 text-sm font-semibold text-[#4A2C18] transition hover:bg-[#4A2C18] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
            >
              Voir tous les circuits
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
    </section>
  );
}
