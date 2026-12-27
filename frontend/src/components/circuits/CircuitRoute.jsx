/**
 * The route of a circuit at a glance: the stops in order, numbered.
 * On phones the stops are stacked with a line between them; on larger screens
 * they run in a row (and wrap onto a new row when there are many).
 * Nothing is shown when the circuit has fewer than 2 stops.
 *
 * Props:
 *  - stops: string[]   e.g. ['Antananarivo', 'Diego-Suarez', 'Nosy Be']
 */
export default function CircuitRoute({ stops }) {
  const list = (stops ?? []).filter(Boolean);
  if (list.length < 2) return null;

  return (
    <section aria-labelledby="circuit-route-title" className="border-b border-amber-900/10 bg-white text-[#3B2313]">
      <div className="mx-auto max-w-7xl px-6 py-10 sm:py-12 lg:px-10">
        <h2 id="circuit-route-title" className="text-xs font-semibold uppercase tracking-[0.25em] text-[#C87D28] sm:text-sm">
          Votre itinéraire
        </h2>

        <ol className="mt-6 flex flex-col md:flex-row md:flex-wrap md:items-center md:gap-y-4">
          {list.map((stop, index) => {
            const isLast = index === list.length - 1;
            return (
              <li key={`${stop}-${index}`} className="relative flex items-center gap-3 pb-6 last:pb-0 md:pb-0">
                {/* Line joining this stop to the next one (phones only) */}
                {!isLast && (
                  <span
                    className="absolute left-[0.9375rem] top-8 h-[calc(100%-1.5rem)] w-px bg-amber-900/20 md:hidden"
                    aria-hidden="true"
                  />
                )}

                <span
                  className={`flex h-[1.875rem] w-[1.875rem] shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isLast ? 'bg-[#C87D28] text-white' : 'bg-[#4A2C18] text-[#FBF7EF]'
                  }`}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>

                <span className="text-base font-semibold text-[#3B2313] sm:text-lg">{stop}</span>

                {/* Arrow to the next stop (larger screens only) */}
                {!isLast && (
                  <svg
                    viewBox="0 0 24 24"
                    className="mx-3 hidden h-5 w-5 shrink-0 text-[#C87D28] md:block"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
