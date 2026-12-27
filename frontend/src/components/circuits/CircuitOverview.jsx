/**
 * The presentation of a circuit: its description (left) and its highlights (right).
 * On phones the highlights go under the description.
 * If there are no highlights, the description uses the full width.
 * If there is neither, nothing is shown.
 *
 * Props:
 *  - description: string    Paragraphs separated by a blank line
 *  - highlights:  string[]
 */
export default function CircuitOverview({ description, highlights }) {
  const paragraphs = (description ?? '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const points = (highlights ?? []).filter(Boolean);

  if (paragraphs.length === 0 && points.length === 0) return null;

  const hasBoth = paragraphs.length > 0 && points.length > 0;

  return (
    <section className="bg-[#FBF7EF] text-[#3B2313]">
      <div
        className={`mx-auto max-w-7xl gap-12 px-6 py-12 sm:py-16 lg:px-10 ${
          hasBoth ? 'grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16' : ''
        }`}
      >
        {paragraphs.length > 0 && (
          <div className={hasBoth ? '' : 'max-w-3xl'}>
            <h2 className="text-2xl font-bold tracking-tight text-[#4A2C18] sm:text-3xl">Le voyage</h2>
            <div className="mt-6 space-y-5 text-base leading-relaxed text-[#5C4029] sm:text-lg sm:leading-8">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        )}

        {points.length > 0 && (
          <aside
            aria-labelledby="circuit-highlights-title"
            className={`h-fit rounded-3xl border border-amber-900/10 bg-white p-6 shadow-sm sm:p-8 ${
              hasBoth ? 'lg:sticky lg:top-28' : 'max-w-3xl'
            }`}
          >
            <h2 id="circuit-highlights-title" className="text-xl font-bold tracking-tight text-[#4A2C18]">
              Les points forts
            </h2>

            <ul className="mt-5 space-y-3.5">
              {points.map((point, index) => (
                <li key={index} className="flex items-start gap-3 text-sm leading-relaxed text-[#5C4029] sm:text-base">
                  <span
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C87D28]/15 text-[#C87D28]"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3 w-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </section>
  );
}
