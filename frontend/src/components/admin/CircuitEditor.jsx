import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { Field, INPUT_CLASS } from './AdminUi';
import StringListEditor from './StringListEditor';
import ItineraryEditor from './ItineraryEditor';
import CircuitImagesCard from './CircuitImagesCard';
import { CIRCUIT_TAGS, formatDuration } from '../../constants/circuits';
import { createLocalId } from '../../utils/localId';

const CIRCUIT_ENDPOINT = '/circuits';

// Same limits as the server (circuitController.ts)
const LIMITS = {
  title: 120,
  summary: 300,
  description: 8000,
  location: 80,
  maxDays: 120,
  stops: { max: 20, length: 80 },
  highlights: { max: 20, length: 200 },
  included: { max: 30, length: 200 },
  itinerary: { max: 60, title: 120, description: 1500 },
  gallery: 30,
};

const toItems = (list) => (Array.isArray(list) ? list : []).map((text) => ({ id: createLocalId(), text: String(text) }));
const cleanItems = (items) => items.map((item) => item.text.trim()).filter(Boolean);
const toId = (value) => (value && typeof value === 'object' ? String(value._id) : value ? String(value) : null);

/* ------------------------------------------------------------------ */
/* Form state                                                          */
/* ------------------------------------------------------------------ */

const EMPTY_FORM = {
  title: '',
  slug: '',
  location: '',
  durationDays: '', // text while typing, converted to a number when saving
  summary: '',
  description: '',
  tags: [],
  stops: [],
  highlights: [],
  itinerary: [],
  included: [],
  notIncluded: [],
  coverImage: null, // id of a Media, or null
  gallery: [], // ids of Media
  sortOrder: '0',
  isFeatured: false,
  isPublished: false,
};

// Circuit from the API -> form values
function toForm(circuit) {
  return {
    ...EMPTY_FORM,
    title: circuit.title ?? '',
    slug: circuit.slug ?? '',
    location: circuit.location ?? '',
    durationDays: circuit.durationDays ? String(circuit.durationDays) : '',
    summary: circuit.summary ?? '',
    description: circuit.description ?? '',
    tags: circuit.tags ?? [],
    stops: toItems(circuit.stops),
    highlights: toItems(circuit.highlights),
    itinerary: (circuit.itinerary ?? []).map((day) => ({
      id: createLocalId(),
      dayStart: day.dayStart ? String(day.dayStart) : '',
      dayEnd: day.dayEnd ? String(day.dayEnd) : '',
      title: day.title ?? '',
      description: day.description ?? '',
    })),
    included: toItems(circuit.included),
    notIncluded: toItems(circuit.notIncluded),
    coverImage: toId(circuit.coverImage),
    gallery: (circuit.gallery ?? []).map(toId).filter(Boolean),
    sortOrder: String(circuit.sortOrder ?? 0),
    isFeatured: Boolean(circuit.isFeatured),
    isPublished: Boolean(circuit.isPublished),
  };
}

// Form values -> request body
function buildPayload(form, { includeSlug }) {
  const payload = {
    title: form.title.trim(),
    location: form.location.trim(),
    durationDays: form.durationDays === '' ? 0 : Number(form.durationDays),
    summary: form.summary.trim(),
    description: form.description.trim(),
    tags: form.tags,
    stops: cleanItems(form.stops),
    highlights: cleanItems(form.highlights),
    itinerary: form.itinerary.map((day) => ({
      dayStart: Number(day.dayStart),
      dayEnd: day.dayEnd === '' ? null : Number(day.dayEnd),
      title: day.title.trim(),
      description: day.description.trim(),
    })),
    included: cleanItems(form.included),
    notIncluded: cleanItems(form.notIncluded),
    coverImage: form.coverImage, // null removes the cover
    gallery: form.gallery,
    sortOrder: form.sortOrder === '' ? 0 : Number(form.sortOrder),
    isFeatured: form.isFeatured,
    isPublished: form.isPublished,
  };

  if (includeSlug && form.slug.trim()) payload.slug = form.slug.trim();
  return payload;
}

// What a circuit needs before it can be published (same rules as the server)
function getPublishChecklist(form) {
  const days = Number(form.durationDays);
  return [
    { label: 'Image de couverture', done: Boolean(form.coverImage) },
    { label: 'Résumé', done: form.summary.trim() !== '' },
    { label: 'Description', done: form.description.trim() !== '' },
    { label: 'Lieu', done: form.location.trim() !== '' },
    { label: 'Durée (au moins 1 jour)', done: Number.isInteger(days) && days >= 1 },
  ];
}

function validateItinerary(itinerary) {
  for (let i = 0; i < itinerary.length; i += 1) {
    const day = itinerary[i];
    const label = `Étape ${i + 1}`;
    const start = Number(day.dayStart);
    if (day.dayStart === '' || !Number.isInteger(start) || start < 1 || start > 365) {
      return `${label} : le jour de début doit être un nombre entier entre 1 et 365.`;
    }
    if (day.dayEnd !== '') {
      const end = Number(day.dayEnd);
      if (!Number.isInteger(end) || end < 1 || end > 365) {
        return `${label} : le dernier jour doit être un nombre entier entre 1 et 365.`;
      }
      if (end < start) return `${label} : le dernier jour ne peut pas être avant le premier.`;
    }
    if (!day.title.trim()) return `${label} : le titre est obligatoire.`;
  }
  return '';
}

// Returns an error message, or '' if the form can be saved
function validate(form) {
  if (!form.title.trim()) return 'Le titre est obligatoire.';

  if (form.durationDays !== '') {
    const days = Number(form.durationDays);
    if (!Number.isInteger(days) || days < 0 || days > LIMITS.maxDays) {
      return `La durée doit être un nombre entier de jours (0 à ${LIMITS.maxDays}).`;
    }
  }

  if (form.sortOrder !== '' && !Number.isInteger(Number(form.sortOrder))) {
    return "L'ordre d'affichage doit être un nombre entier.";
  }

  if (cleanItems(form.stops).length > LIMITS.stops.max) return `Le trajet est limité à ${LIMITS.stops.max} étapes.`;
  if (cleanItems(form.highlights).length > LIMITS.highlights.max) return `Les points forts sont limités à ${LIMITS.highlights.max}.`;
  if (cleanItems(form.included).length > LIMITS.included.max) return `La liste « inclus » est limitée à ${LIMITS.included.max} éléments.`;
  if (cleanItems(form.notIncluded).length > LIMITS.included.max) return `La liste « non inclus » est limitée à ${LIMITS.included.max} éléments.`;
  if (form.gallery.length > LIMITS.gallery) return `La galerie est limitée à ${LIMITS.gallery} médias.`;

  const itineraryProblem = validateItinerary(form.itinerary);
  if (itineraryProblem) return itineraryProblem;

  if (form.isPublished) {
    const missing = getPublishChecklist(form)
      .filter((item) => !item.done)
      .map((item) => item.label.toLowerCase());
    if (missing.length > 0) {
      return `Pour publier ce circuit, complétez : ${missing.join(', ')}.`;
    }
  }

  return '';
}

/* ------------------------------------------------------------------ */
/* Small UI pieces                                                     */
/* ------------------------------------------------------------------ */

function Card({ title, description, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Switch({ checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800">{label}</p>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 ${
          checked ? 'bg-emerald-500' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

function BackButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      <BackIcon />
      Retour aux circuits
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* The form                                                            */
/* ------------------------------------------------------------------ */

function CircuitForm({ circuit, notice, onBack, onCreated }) {
  const isEdit = Boolean(circuit);

  const [form, setForm] = useState(() => (circuit ? toForm(circuit) : EMPTY_FORM));
  // Last saved values: used to detect unsaved changes and to know if the slug was edited
  const [baseline, setBaseline] = useState(form);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const isDirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const checklist = getPublishChecklist(form);
  const missingCount = checklist.filter((item) => !item.done).length;

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  function toggleTag(id) {
    update('tags', form.tags.includes(id) ? form.tags.filter((tag) => tag !== id) : [...form.tags, id]);
  }

  function handleBack() {
    if (isDirty && !window.confirm('Quitter sans enregistrer vos modifications ?')) return;
    onBack();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaved(false);

    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        const slugEdited = form.slug.trim() !== baseline.slug;
        const data = await apiRequest(
          `${CIRCUIT_ENDPOINT}/${circuit._id}`,
          'PUT',
          buildPayload(form, { includeSlug: slugEdited })
        );
        // Re-sync with what the server really saved (cleaned lists, sorted itinerary, final slug)
        const fresh = toForm(data.circuit);
        setForm(fresh);
        setBaseline(fresh);
        setSaved(true);
      } else {
        const data = await apiRequest(CIRCUIT_ENDPOINT, 'POST', buildPayload(form, { includeSlug: true }));
        // Reopens the editor on the new circuit, so the owner can keep completing it
        onCreated(data.circuit._id);
        return;
      }
    } catch (err) {
      setError(err?.message || "Une erreur est survenue. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackButton onClick={handleBack} />

        <div className="flex items-center gap-3">
          <h2 className="max-w-[16rem] truncate text-lg font-bold text-slate-900 sm:max-w-md">
            {isEdit ? baseline.title || 'Circuit' : 'Nouveau circuit'}
          </h2>
          {isEdit && (
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                baseline.isPublished
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  : 'bg-amber-50 text-amber-700 ring-amber-200'
              }`}
            >
              {baseline.isPublished ? 'Publié' : 'Brouillon'}
            </span>
          )}
        </div>
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          {notice}
        </p>
      )}

      {/* General information */}
      <Card title="Informations générales" description="Ce que les visiteurs voient en premier : sur la carte du circuit et en haut de sa page.">
        <Field label="Titre du circuit">
          <input
            type="text"
            value={form.title}
            maxLength={LIMITS.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Ex. Le Grand Nord de Madagascar"
            className={INPUT_CLASS}
          />
        </Field>

        <Field
          label="Adresse web (slug)"
          hint={
            isEdit
              ? 'Attention : la modifier casse les liens déjà partagés. Elle ne change pas quand vous modifiez le titre.'
              : "Laissez vide : elle est créée à partir du titre (ex. le-grand-nord-de-madagascar)."
          }
        >
          <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-400/30">
            <span className="select-none border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
              /circuits/
            </span>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => update('slug', e.target.value)}
              placeholder="généré-automatiquement"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Lieu / région">
            <input
              type="text"
              value={form.location}
              maxLength={LIMITS.location}
              onChange={(e) => update('location', e.target.value)}
              placeholder="Ex. Nord de Madagascar"
              className={INPUT_CLASS}
            />
          </Field>

          <Field
            label="Durée (en jours)"
            hint={form.durationDays !== '' ? `Affiché : ${formatDuration(Number(form.durationDays))}` : 'Ex. 10'}
          >
            <input
              type="number"
              min="0"
              max={LIMITS.maxDays}
              value={form.durationDays}
              onChange={(e) => update('durationDays', e.target.value)}
              className={INPUT_CLASS}
            />
          </Field>
        </div>

        <Field
          label="Résumé"
          hint={`${form.summary.length}/${LIMITS.summary} · Une ou deux phrases, affichées sur la carte du circuit.`}
        >
          <textarea
            value={form.summary}
            maxLength={LIMITS.summary}
            onChange={(e) => update('summary', e.target.value)}
            rows={3}
            placeholder="Ex. Des paysages sauvages du Nord jusqu'aux eaux turquoise de Nosy Be."
            className={`${INPUT_CLASS} resize-y`}
          />
        </Field>

        <Field
          label="Description"
          hint={`${form.description.length}/${LIMITS.description} · Séparez les paragraphes par une ligne vide.`}
        >
          <textarea
            value={form.description}
            maxLength={LIMITS.description}
            onChange={(e) => update('description', e.target.value)}
            rows={10}
            placeholder="Présentez le voyage : les régions traversées, l'ambiance, ce qui le rend unique…"
            className={`${INPUT_CLASS} resize-y`}
          />
        </Field>
      </Card>

      {/* Themes */}
      <Card title="Thèmes" description="Utilisés pour filtrer les circuits sur le site. Plusieurs choix possibles.">
        <div className="flex flex-wrap gap-2">
          {CIRCUIT_TAGS.map((tag) => {
            const selected = form.tags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleTag(tag.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  selected
                    ? 'bg-emerald-500 text-white shadow'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Images */}
      <Card
        title="Images"
        description="Choisissez parmi les médias de catégorie « Circuit ». Pour en ajouter, enregistrez d'abord ce brouillon, puis allez dans Médias."
      >
        <CircuitImagesCard
          coverId={form.coverImage}
          galleryIds={form.gallery}
          onCoverChange={(id) => update('coverImage', id)}
          onGalleryChange={(ids) => update('gallery', ids)}
          maxGallery={LIMITS.gallery}
        />
      </Card>

      {/* Route */}
      <Card title="Trajet" description="Les villes ou sites principaux, dans l'ordre du voyage.">
        <StringListEditor
          items={form.stops}
          onChange={(items) => update('stops', items)}
          maxItems={LIMITS.stops.max}
          maxLength={LIMITS.stops.length}
          placeholder="Ex. Diego-Suarez"
          addLabel="Ajouter une étape"
          emptyText="Aucune étape de trajet."
          itemLabel="Étape du trajet"
        />
        {cleanItems(form.stops).length >= 2 && (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            <span className="font-semibold text-slate-700">Aperçu : </span>
            {cleanItems(form.stops).join(' → ')}
          </p>
        )}
      </Card>

      {/* Highlights */}
      <Card title="Points forts" description="Ce qui fait la valeur du voyage, en phrases courtes.">
        <StringListEditor
          items={form.highlights}
          onChange={(items) => update('highlights', items)}
          maxItems={LIMITS.highlights.max}
          maxLength={LIMITS.highlights.length}
          placeholder="Ex. Les Tsingy Rouges au coucher du soleil"
          addLabel="Ajouter un point fort"
          emptyText="Aucun point fort."
          itemLabel="Point fort"
          hint="Astuce : collez une liste (une ligne par point fort), elle sera découpée automatiquement."
        />
      </Card>

      {/* Itinerary */}
      <Card title="Programme jour par jour" description="Le détail du voyage, étape par étape.">
        <ItineraryEditor
          days={form.itinerary}
          onChange={(days) => update('itinerary', days)}
          durationDays={form.durationDays}
          maxSteps={LIMITS.itinerary.max}
          titleMax={LIMITS.itinerary.title}
          descriptionMax={LIMITS.itinerary.description}
        />
      </Card>

      {/* Included / not included */}
      <Card title="Inclus / Non inclus" description="Ce que comprend le circuit, et ce qui reste à la charge du voyageur.">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">Ce qui est inclus</h3>
            <StringListEditor
              items={form.included}
              onChange={(items) => update('included', items)}
              maxItems={LIMITS.included.max}
              maxLength={LIMITS.included.length}
              placeholder="Ex. Transport en 4x4"
              addLabel="Ajouter"
              emptyText="Rien d'indiqué."
              itemLabel="Élément inclus"
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">Ce qui n'est pas inclus</h3>
            <StringListEditor
              items={form.notIncluded}
              onChange={(items) => update('notIncluded', items)}
              maxItems={LIMITS.included.max}
              maxLength={LIMITS.included.length}
              placeholder="Ex. Vols internationaux"
              addLabel="Ajouter"
              emptyText="Rien d'indiqué."
              itemLabel="Élément non inclus"
            />
          </div>
        </div>
      </Card>

      {/* Publication */}
      <Card title="Publication" description="Un brouillon n'est visible que dans le tableau de bord.">
        <Switch
          checked={form.isPublished}
          onChange={(value) => update('isPublished', value)}
          label="Publier ce circuit"
          description="Le circuit devient visible sur le site."
        />

        <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Pour pouvoir publier
            {missingCount > 0 ? ` · ${missingCount} élément${missingCount > 1 ? 's' : ''} à compléter` : ' · tout est prêt'}
          </p>
          <ul className="mt-3 space-y-1.5">
            {checklist.map((item) => (
              <li key={item.label} className={`flex items-center gap-2 text-sm ${item.done ? 'text-emerald-700' : 'text-slate-500'}`}>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    item.done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                  }`}
                  aria-hidden="true"
                >
                  {item.done ? '✓' : '·'}
                </span>
                {item.label}
              </li>
            ))}
          </ul>
        </div>

        <Switch
          checked={form.isFeatured}
          onChange={(value) => update('isFeatured', value)}
          label="Mettre à la une"
          description="Pour mettre ce circuit en avant sur le site."
        />

        <Field label="Ordre d'affichage" hint="Les plus petits numéros apparaissent en premier.">
          <input
            type="number"
            value={form.sortOrder}
            onChange={(e) => update('sortOrder', e.target.value)}
            className={`${INPUT_CLASS} sm:max-w-[10rem]`}
          />
        </Field>
      </Card>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      )}

      {/* Save bar (stays visible while scrolling) */}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-slate-200 backdrop-blur">
        <p className="px-1 text-sm" role="status">
          {saved ? (
            <span className="font-medium text-emerald-700">Modifications enregistrées.</span>
          ) : isDirty ? (
            <span className="text-amber-700">Modifications non enregistrées</span>
          ) : (
            <span className="text-slate-400">Aucune modification</span>
          )}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleBack}
            disabled={saving}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer le circuit'}
          </button>
        </div>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Editor: loads the circuit (when editing), then shows the form       */
/* ------------------------------------------------------------------ */

/**
 * Props:
 *  - circuitId: id of the circuit to edit, or null to create a new one
 *  - notice:    optional success message shown at the top (e.g. after creation)
 *  - onBack:    () => void            Go back to the list
 *  - onCreated: (newId) => void       Called after a creation; the parent reopens the editor on it
 *
 * Render it with key={circuitId ?? 'new'} so it starts fresh for each circuit.
 */
export default function CircuitEditor({ circuitId, notice = '', onBack, onCreated }) {
  const [state, setState] = useState(() =>
    circuitId ? { status: 'loading' } : { status: 'ready', circuit: null }
  );

  useEffect(() => {
    if (!circuitId) return undefined;
    let cancelled = false;

    async function load() {
      try {
        const circuit = await apiRequest(`${CIRCUIT_ENDPOINT}/admin/${circuitId}`, 'GET');
        if (!cancelled) setState({ status: 'ready', circuit });
      } catch (err) {
        if (!cancelled) {
          setState({ status: 'error', message: err?.message || 'Impossible de charger ce circuit.' });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [circuitId]);

  if (state.status === 'loading') {
    return (
      <div className="space-y-6" role="status" aria-label="Chargement du circuit">
        <BackButton onClick={onBack} />
        <div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
        <div className="h-32 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="space-y-6">
        <BackButton onClick={onBack} />
        <p role="alert" className="rounded-2xl bg-rose-50 p-6 text-center text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {state.message}
        </p>
      </div>
    );
  }

  return <CircuitForm circuit={state.circuit} notice={notice} onBack={onBack} onCreated={onCreated} />;
}
