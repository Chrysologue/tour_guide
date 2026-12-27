function formatDays(dayStart, dayEnd) {
  if (dayEnd && dayEnd > dayStart) return `Jours ${dayStart}-${dayEnd}`;
  return `Jour ${dayStart}`;
}

/**
 * Day-by-day program of a circuit, as a vertical timeline.
 * Nothing is shown when the circuit has no program.
 *
 * Props:
 *  - itinerary: [{ dayStart, dayEnd, title, description }]   (already sorted by the server)
 */
export default function CircuitItinerary({ itinerary }) {
  const steps = (itinerary ?? []).filter((step) => step?.title);
  if (steps.length === 0) return null;

  return (
    <section aria-labelledby="circuit-program-title" className="bg-white text-[#3B2313]">
      <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
        <h2 id="circuit-program-title" className="text-2xl font-bold tracking-tight text-[#4A2C18] sm:text-3xl">
          Programme jour par jour
        </h2>
        <p className="mt-2 text-sm text-[#7C5A3C] sm:text-base">Le détail de votre voyage, étape par étape.</p>

        <ol className="mt-8 max-w-4xl sm:mt-10">
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            const paragraphs = (step.description ?? '')
              .split(/\n\s*\n/)
              .map((paragraph) => paragraph.trim())
              .filter(Boolean);

            return (
              <li key={`${step.dayStart}-${index}`} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-x-6">
                {/* Timeline: a dot, and a line down to the next step */}
                <div className="flex flex-col items-center" aria-hidden="true">
                  <span className="mt-6 h-4 w-4 shrink-0 rounded-full border-4 border-[#C87D28] bg-white sm:h-5 sm:w-5" />
                  {!isLast && <span className="w-px flex-1 bg-amber-900/20" />}
                </div>

                <div className={isLast ? '' : 'pb-6 sm:pb-8'}>
                  <div className="rounded-3xl bg-[#FBF7EF] p-5 ring-1 ring-amber-900/10 sm:p-7">
                    <p className="inline-flex rounded-full bg-[#4A2C18] px-3 py-1 text-xs font-semibold tracking-wide text-[#FBF7EF]">
                      {formatDays(step.dayStart, step.dayEnd)}
                    </p>

                    <h3 className="mt-3 text-lg font-bold leading-snug text-[#3B2313] sm:text-xl">{step.title}</h3>

                    {paragraphs.length > 0 && (
                      <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#5C4029] sm:text-base sm:leading-7">
                        {paragraphs.map((paragraph, i) => (
                          <p key={i} className="whitespace-pre-line">
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
