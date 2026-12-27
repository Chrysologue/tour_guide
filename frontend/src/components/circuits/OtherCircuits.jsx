import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import CircuitCard from './CircuitCard';

const HOW_MANY = 3;

/**
 * "Vous aimerez aussi": a few other published circuits, shown at the bottom of a circuit page.
 * Nothing is shown while loading, if the request fails, or if there is no other circuit,
 * because this section is a bonus and must never get in the way of the page.
 *
 * Props:
 *  - currentSlug: string   Slug of the circuit being read (it is left out of the list)
 */
export default function OtherCircuits({ currentSlug }) {
  const [circuits, setCircuits] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(
          `/circuits?limit=${HOW_MANY}&exclude=${encodeURIComponent(currentSlug)}`,
          'GET'
        );
        if (!cancelled) setCircuits(data?.circuits ?? []);
      } catch {
        // Not important enough to show an error
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [currentSlug]);

  if (circuits.length === 0) return null;

  return (
    <section aria-labelledby="other-circuits-title" className="bg-[#FBF7EF] text-[#3B2313]">
      <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="other-circuits-title" className="text-2xl font-bold tracking-tight text-[#4A2C18] sm:text-3xl">
              Vous aimerez aussi
            </h2>
            <p className="mt-2 text-sm text-[#7C5A3C] sm:text-base">D’autres façons de découvrir Madagascar.</p>
          </div>

          <Link
            to="/circuits"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#C87D28] transition hover:text-[#b06b1e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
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

        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {circuits.map((circuit) => (
            <li key={circuit._id}>
              <CircuitCard circuit={circuit} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
