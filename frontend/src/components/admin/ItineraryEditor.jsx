import { PlusIcon, TrashIcon, INPUT_CLASS } from './AdminUi';
import { createLocalId } from '../../utils/localId';

function formatDayRange(start, end) {
  const s = Number(start);
  const e = Number(end);
  if (!Number.isInteger(s) || s < 1) return 'Jour ?';
  if (Number.isInteger(e) && e > s) return `Jours ${s}-${e}`;
  return `Jour ${s}`;
}

/**
 * Day-by-day program.
 *  - days: [{ id, dayStart, dayEnd, title, description }]  (day fields are strings while typing)
 */
export default function ItineraryEditor({ days, onChange, durationDays, maxSteps, titleMax, descriptionMax }) {
  function patch(id, changes) {
    onChange(days.map((day) => (day.id === id ? { ...day, ...changes } : day)));
  }

  function addStep() {
    if (days.length >= maxSteps) return;
    const lastUsed = days.reduce((max, day) => {
      const end = Number(day.dayEnd) || Number(day.dayStart) || 0;
      return Math.max(max, end);
    }, 0);
    const next = Math.min(lastUsed + 1, 365);
    onChange([...days, { id: createLocalId(), dayStart: String(next), dayEnd: '', title: '', description: '' }]);
  }

  const duration = Number(durationDays) || 0;

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">
        Les étapes sont classées automatiquement par jour à l'enregistrement. Pour un séjour de plusieurs jours au
        même endroit, remplissez « Au jour ».
      </p>

      {days.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500">
          Aucune étape pour le moment.
        </p>
      )}

      {days.map((day, index) => {
        const end = Number(day.dayEnd) || Number(day.dayStart) || 0;
        const beyond = duration > 0 && end > duration;
        return (
          <div key={day.id} className="space-y-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                {formatDayRange(day.dayStart, day.dayEnd)}
              </span>
              <button
                type="button"
                onClick={() => onChange(days.filter((d) => d.id !== day.id))}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                aria-label={`Supprimer l'étape ${index + 1}`}
              >
                <TrashIcon />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600">Du jour</span>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={day.dayStart}
                  onChange={(e) => patch(day.id, { dayStart: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600">Au jour (facultatif)</span>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={day.dayEnd}
                  onChange={(e) => patch(day.id, { dayEnd: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
            </div>

            {beyond && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">
                Cette étape dépasse la durée du circuit ({duration} jours). Vérifiez les numéros de jour.
              </p>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">Titre</span>
              <input
                type="text"
                value={day.title}
                maxLength={titleMax}
                onChange={(e) => patch(day.id, { title: e.target.value })}
                placeholder="Ex. Antananarivo → Diego-Suarez"
                className={INPUT_CLASS}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">
                Description <span className="font-normal text-slate-400">({day.description.length}/{descriptionMax})</span>
              </span>
              <textarea
                value={day.description}
                maxLength={descriptionMax}
                onChange={(e) => patch(day.id, { description: e.target.value })}
                rows={4}
                className={`${INPUT_CLASS} resize-y`}
              />
            </label>
          </div>
        );
      })}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={addStep}
          disabled={days.length >= maxSteps}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusIcon />
          Ajouter une étape
        </button>
        <span className="text-xs text-slate-400">
          {days.length}/{maxSteps}
        </span>
      </div>
    </div>
  );
}
