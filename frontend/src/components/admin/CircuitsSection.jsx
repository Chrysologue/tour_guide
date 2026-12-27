import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import { Modal, MediaThumb, PlusIcon, EditIcon, TrashIcon } from './AdminUi';
import { formatDuration, getTagLabel } from '../../constants/circuits';
import CircuitEditor from './CircuitEditor';

const CIRCUIT_ENDPOINT = '/circuits';

const FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'published', label: 'Publiés' },
  { id: 'draft', label: 'Brouillons' },
];

const NOTICE_STYLE = {
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  error: 'bg-rose-50 text-rose-700 ring-rose-200',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
};

/**
 * Dashboard section "Circuits": list of all circuits (published and drafts).
 *
 * Props:
 *  - search: optional text from the header search bar (filters by title or location)
 */
export default function CircuitsSection({ search = '' }) {
  const [circuits, setCircuits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error' | 'info', text }
  const [busyId, setBusyId] = useState(null); // circuit being published / unpublished

  // Editor: null = list is shown, { id: null } = new circuit, { id: '...' } = editing that circuit
  const [editor, setEditor] = useState(null);

  // Delete flow
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(`${CIRCUIT_ENDPOINT}/admin/all`, 'GET');
        if (cancelled) return;
        setCircuits(Array.isArray(data) ? data : []);
        setLoadError('');
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || 'Impossible de charger les circuits.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  const counts = useMemo(
    () => ({
      all: circuits.length,
      published: circuits.filter((c) => c.isPublished).length,
      draft: circuits.filter((c) => !c.isPublished).length,
    }),
    [circuits]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return circuits.filter((circuit) => {
      if (filter === 'published' && !circuit.isPublished) return false;
      if (filter === 'draft' && circuit.isPublished) return false;
      if (!q) return true;
      return (
        circuit.title.toLowerCase().includes(q) ||
        (circuit.location || '').toLowerCase().includes(q)
      );
    });
  }, [circuits, filter, search]);

  // Opens the editor: on a new circuit (no argument) or on an existing one
  function openEditor(circuit) {
    setNotice(null);
    setEditor({ id: circuit ? circuit._id : null, notice: '' });
  }

  // Back to the list, reloaded because the circuit may have changed
  function closeEditor() {
    setEditor(null);
    reload();
  }

  async function togglePublished(circuit) {
    setBusyId(circuit._id);
    setNotice(null);

    try {
      await apiRequest(`${CIRCUIT_ENDPOINT}/${circuit._id}`, 'PUT', {
        isPublished: !circuit.isPublished,
      });

      setCircuits((list) =>
        list.map((item) =>
          item._id === circuit._id ? { ...item, isPublished: !circuit.isPublished } : item
        )
      );
      setNotice({
        type: 'success',
        text: circuit.isPublished ? 'Circuit dépublié (brouillon).' : 'Circuit publié.',
      });
    } catch (err) {
      // For example: "Pour publier ce circuit, complétez : image de couverture, durée."
      setNotice({ type: 'error', text: err?.message || 'Action impossible. Réessayez.' });
    } finally {
      setBusyId(null);
    }
  }

  function openDelete(circuit) {
    setToDelete(circuit);
    setDeleteError('');
  }

  function closeDelete() {
    if (deleting) return;
    setToDelete(null);
  }

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError('');

    try {
      await apiRequest(`${CIRCUIT_ENDPOINT}/${toDelete._id}`, 'DELETE');
      setCircuits((list) => list.filter((item) => item._id !== toDelete._id));
      setNotice({ type: 'success', text: `Circuit « ${toDelete.title} » supprimé.` });
      setToDelete(null);
    } catch (err) {
      setDeleteError(err?.message || 'Suppression impossible. Réessayez.');
    } finally {
      setDeleting(false);
    }
  }

  if (editor) {
    return (
      <CircuitEditor
        key={editor.id ?? 'new'}
        circuitId={editor.id}
        notice={editor.notice}
        onBack={closeEditor}
        onCreated={(newId) =>
          setEditor({
            id: newId,
            notice: 'Circuit créé en brouillon. Vous pouvez continuer à le compléter.',
          })
        }
      />
    );
  }

  return (
    <section className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  active
                    ? 'bg-slate-900 text-white shadow'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {counts[item.id]}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => openEditor()}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <PlusIcon />
          Nouveau circuit
        </button>
      </div>

      {/* Notice */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${NOTICE_STYLE[notice.type]}`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="animate-pulse overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <div className="h-44 bg-slate-200" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && loadError && (
        <div className="rounded-2xl bg-rose-50 p-6 text-center ring-1 ring-rose-200">
          <p className="text-sm font-medium text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Empty */}
      {!loading && !loadError && visible.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {circuits.length === 0
              ? 'Aucun circuit pour le moment.'
              : 'Aucun circuit ne correspond à votre recherche.'}
          </p>
          {circuits.length === 0 && (
            <p className="mt-1 text-sm text-slate-500">
              Créez votre premier circuit avec le bouton « Nouveau circuit ».
            </p>
          )}
        </div>
      )}

      {/* Circuits */}
      {!loading && !loadError && visible.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((circuit) => (
            <article
              key={circuit._id}
              className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg"
            >
              <div className="relative">
                {circuit.coverImage ? (
                  <MediaThumb media={circuit.coverImage} className="h-44 w-full" />
                ) : (
                  <div className="flex h-44 w-full items-center justify-center bg-slate-100 text-xs font-medium text-slate-400">
                    Pas d’image de couverture
                  </div>
                )}

                <span
                  className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                    circuit.isPublished
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      : 'bg-amber-50 text-amber-700 ring-amber-200'
                  }`}
                >
                  {circuit.isPublished ? 'Publié' : 'Brouillon'}
                </span>

                {circuit.isFeatured && (
                  <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                    ★ À la une
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900">{circuit.title}</h3>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {circuit.location || 'Lieu à définir'} · {formatDuration(circuit.durationDays)}
                  </p>
                </div>

                {circuit.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">
                    {circuit.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {getTagLabel(tag)}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditor(circuit)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <EditIcon />
                    Modifier
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePublished(circuit)}
                    disabled={busyId === circuit._id}
                    className="flex flex-1 items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busyId === circuit._id ? '…' : circuit.isPublished ? 'Dépublier' : 'Publier'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openDelete(circuit)}
                    aria-label={`Supprimer ${circuit.title}`}
                    className="flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      {toDelete && (
        <Modal title="Supprimer ce circuit ?" onClose={closeDelete} busy={deleting}>
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              {toDelete.coverImage ? (
                <MediaThumb media={toDelete.coverImage} className="h-16 w-16 shrink-0 rounded-xl" />
              ) : (
                <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-200" />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{toDelete.title}</p>
                <p className="text-xs text-slate-500">{toDelete.isPublished ? 'Publié' : 'Brouillon'}</p>
              </div>
            </div>

            <p className="text-sm text-slate-600">
              Le circuit sera supprimé définitivement et ne sera plus visible sur le site. Ses images
              restent dans Médias et pourront être réutilisées. Cette action est irréversible.
            </p>

            {deleteError && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">
                {deleteError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDelete}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? 'Suppression…' : 'Supprimer le circuit'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
