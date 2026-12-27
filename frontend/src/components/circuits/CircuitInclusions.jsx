function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function InclusionList({ id, title, items, included }) {
  return (
    <div aria-labelledby={id} className="h-full rounded-3xl border border-amber-900/10 bg-white p-6 shadow-sm sm:p-8">
      <h3 id={id} className="text-xl font-bold tracking-tight text-[#4A2C18]">
        {title}
      </h3>

      <ul className="mt-5 space-y-3.5">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-3 text-sm leading-relaxed text-[#5C4029] sm:text-base">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                included ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'
              }`}
              aria-hidden="true"
            >
              {included ? <CheckIcon /> : <CrossIcon />}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * What the price of the circuit includes, and what it does not.
 * Two columns on large screens, stacked on phones. A list that is empty is left out,
 * and nothing is shown when both are empty.
 *
 * Props:
 *  - included:    string[]
 *  - notIncluded: string[]
 */
export default function CircuitInclusions({ included, notIncluded }) {
  const yes = (included ?? []).filter(Boolean);
  const no = (notIncluded ?? []).filter(Boolean);
  if (yes.length === 0 && no.length === 0) return null;

  const both = yes.length > 0 && no.length > 0;

  return (
    <section aria-labelledby="circuit-inclusions-title" className="bg-[#FBF7EF] text-[#3B2313]">
      <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16 lg:px-10">
        <h2 id="circuit-inclusions-title" className="text-2xl font-bold tracking-tight text-[#4A2C18] sm:text-3xl">
          Ce que comprend le circuit
        </h2>

        <div className={`mt-8 grid gap-6 sm:mt-10 lg:gap-8 ${both ? 'md:grid-cols-2' : 'max-w-2xl'}`}>
          {yes.length > 0 && <InclusionList id="circuit-included-title" title="Inclus" items={yes} included />}
          {no.length > 0 && <InclusionList id="circuit-not-included-title" title="Non inclus" items={no} included={false} />}
        </div>
      </div>
    </section>
  );
}
