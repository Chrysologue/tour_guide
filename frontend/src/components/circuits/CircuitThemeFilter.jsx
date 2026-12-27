import { CIRCUIT_TAGS } from '../../constants/circuits';

const OPTIONS = [{ id: '', label: 'Tous les circuits' }, ...CIRCUIT_TAGS];

/**
 * Row of theme buttons above the circuits grid.
 *
 * Props:
 *  - value:    string                 Selected theme id, or '' for all circuits
 *  - onChange: (themeId: string) => void
 *
 * On small screens the row scrolls sideways instead of wrapping onto several lines.
 */
export default function CircuitThemeFilter({ value, onChange }) {
  return (
    <nav aria-label="Filtrer les circuits par thème" className="-mx-6 overflow-x-auto px-6 sm:mx-0 sm:overflow-visible sm:px-0">
      <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap sm:justify-center">
        {OPTIONS.map((option) => {
          const selected = option.id === value;
          return (
            <li key={option.id || 'all'}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(option.id)}
                className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2 ${
                  selected
                    ? 'bg-[#4A2C18] text-[#FBF7EF] shadow-md'
                    : 'bg-white text-[#7C5A3C] ring-1 ring-amber-900/15 hover:bg-[#F4ECDD] hover:text-[#4A2C18]'
                }`}
              >
                {option.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
