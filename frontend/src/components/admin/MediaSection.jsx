import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import AlbumsPanel from './AlbumsPanel';
import {
  Field,
  Modal,
  MediaThumb,
  PlusIcon,
  EditIcon,
  TrashIcon,
  UploadIcon,
  PlayIcon,
  INPUT_CLASS,
} from './AdminUi';

/* ---------- Constants ---------- */
// Must match the app.use(...) paths in the backend
const MEDIA_ENDPOINT = '/medias';
const ALBUM_ENDPOINT = '/albums';

const FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'circuit', label: 'Circuits' },
  { id: 'gallery', label: 'Galerie' },
  { id: 'hero', label: 'Hero' },
];

const CATEGORY_LABEL = { circuit: 'Circuit', gallery: 'Galerie', hero: 'Hero' };

const CATEGORY_STYLE = {
  circuit: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  gallery: 'bg-sky-50 text-sky-700 ring-sky-200',
  hero: 'bg-amber-50 text-amber-700 ring-amber-200',
};

/* ---------- Create / Edit photo form ---------- */
function MediaFormModal({ mode, media, albums, onClose, onSaved }) {
  const isEdit = mode === 'edit';
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState(media?.category ?? 'circuit');
  const [altText, setAltText] = useState(media?.altText ?? '');
  const [sortOrder, setSortOrder] = useState(String(media?.sortOrder ?? 0));
  const [albumId, setAlbumId] = useState(media?.albumId ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const isVideoPreview = file?.type?.startsWith('video/');
  const needsAlbum = category === 'gallery';
  const noAlbumYet = needsAlbum && albums.length === 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isEdit && !file) {
      setError('Veuillez choisir une image ou une vidéo.');
      return;
    }
    if (category === 'circuit' && !altText.trim()) {
      setError('Le titre est obligatoire pour une image de circuit (ex. le nom du circuit).');
      return;
    }
    if (needsAlbum && !albumId) {
      setError('Choisissez un album pour cette photo de la galerie.');
      return;
    }

    const chosenAlbumId = needsAlbum ? albumId : '';

    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`${MEDIA_ENDPOINT}/${media._id}`, 'PUT', {
          altText: altText.trim(),
          category,
          albumId: chosenAlbumId,
          sortOrder: Number(sortOrder) || 0,
        });
      } else {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', category);
        formData.append('altText', altText.trim());
        formData.append('albumId', chosenAlbumId);
        formData.append('sortOrder', String(Number(sortOrder) || 0));
        await apiRequest(MEDIA_ENDPOINT, 'POST', formData);
      }
      onSaved(isEdit ? 'Média mis à jour.' : 'Média ajouté.');
    } catch (err) {
      setError(err?.message || 'Une erreur est survenue. Réessayez.');
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? 'Modifier le média' : 'Ajouter un média'} onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* File picker (creation only) */}
        {isEdit ? (
          <MediaThumb media={media} className="h-48 w-full rounded-2xl" />
        ) : (
          <label className="group flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40">
            {preview ? (
              isVideoPreview ? (
                <video src={preview} muted className="h-48 w-full object-cover" />
              ) : (
                <img src={preview} alt="Aperçu" className="h-48 w-full object-cover" />
              )
            ) : (
              <span className="flex flex-col items-center gap-2 px-4 py-10 text-slate-500 group-hover:text-emerald-600">
                <UploadIcon />
                <span className="text-sm font-medium">Cliquez pour choisir un fichier</span>
                <span className="text-xs text-slate-400">Image ou vidéo</span>
              </span>
            )}
            <input
              type="file"
              accept="image/*,video/*"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}

        {!isEdit && file && (
          <p className="truncate text-xs text-slate-500">
            {file.name} · {(file.size / (1024 * 1024)).toFixed(1)} Mo
          </p>
        )}

        <Field label="Catégorie">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={INPUT_CLASS}>
            <option value="circuit">Circuit</option>
            <option value="gallery">Galerie</option>
            <option value="hero">Hero (bannière)</option>
          </select>
        </Field>

        {needsAlbum && (
          <Field
            label="Album"
            hint={
              noAlbumYet
                ? undefined
                : "Les albums se créent dans l'onglet « Albums » de la galerie."
            }
          >
            {noAlbumYet ? (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">
                Aucun album n’existe encore. Créez d’abord un album dans l’onglet « Albums » de la galerie.
              </p>
            ) : (
              <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className={INPUT_CLASS}>
                <option value="">Choisir un album…</option>
                {albums.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}

        <Field
          label={category === 'circuit' ? 'Titre (nom du circuit)' : 'Titre / description'}
          hint={
            category === 'circuit'
              ? 'Ce titre apparaît dans la liste de choix quand vous créez un circuit.'
              : undefined
          }
        >
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder={category === 'circuit' ? 'Ex. Tsingy de Bemaraha' : 'Décrivez le média'}
            className={INPUT_CLASS}
          />
        </Field>

        <Field label="Ordre d'affichage" hint="Les plus petits numéros apparaissent en premier.">
          <input
            type="number"
            min="0"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className={INPUT_CLASS}
          />
        </Field>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving || noAlbumYet}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (isEdit ? 'Enregistrement…' : 'Envoi en cours…') : isEdit ? 'Enregistrer' : 'Ajouter'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Main section ---------- */
/**
 * Props:
 *  - search: optional string (from the header search bar) to filter by title
 */
export default function MediaSection({ search = '' }) {
  const [items, setItems] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState('all');
  const [galleryView, setGalleryView] = useState('photos'); // 'photos' | 'albums'
  const [albumFilter, setAlbumFilter] = useState('all'); // 'all' | album id
  const [form, setForm] = useState(null); // null | { mode: 'create' } | { mode: 'edit', media }
  const [notice, setNotice] = useState('');

  // Photo delete flow
  const [toDelete, setToDelete] = useState(null);
  const [withCircuit, setWithCircuit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [mediaData, albumData] = await Promise.all([
          apiRequest(MEDIA_ENDPOINT, 'GET'),
          apiRequest(ALBUM_ENDPOINT, 'GET'),
        ]);
        if (cancelled) return;
        setItems(Array.isArray(mediaData) ? mediaData : mediaData?.media ?? []);
        setAlbums(Array.isArray(albumData) ? albumData : []);
        setLoadError('');
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || 'Impossible de charger les médias.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function refresh() {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  const albumNameById = useMemo(() => new Map(albums.map((a) => [a._id, a.name])), [albums]);
  const albumsWithPhotos = useMemo(() => albums.filter((a) => a.count > 0), [albums]);

  const counts = useMemo(() => {
    const result = { all: items.length, circuit: 0, gallery: 0, hero: 0 };
    items.forEach((m) => {
      if (result[m.category] !== undefined) result[m.category] += 1;
    });
    return result;
  }, [items]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (filter !== 'all' && m.category !== filter) return false;
      if (filter === 'gallery' && albumFilter !== 'all' && m.albumId !== albumFilter) return false;
      if (!q) return true;
      return (
        (m.altText || '').toLowerCase().includes(q) ||
        (albumNameById.get(m.albumId) || '').toLowerCase().includes(q)
      );
    });
  }, [items, filter, albumFilter, search, albumNameById]);

  const showAlbums = filter === 'gallery' && galleryView === 'albums';

  function handleSaved(message) {
    setForm(null);
    setNotice(message);
    refresh();
  }

  function handleAlbumsChanged(message) {
    if (message) setNotice(message);
    setAlbumFilter('all');
    refresh();
  }

  function openDelete(media) {
    setToDelete(media);
    setWithCircuit(false);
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
      const query = toDelete.category === 'circuit' && withCircuit ? '?deleteCircuit=true' : '';
      await apiRequest(`${MEDIA_ENDPOINT}/${toDelete._id}${query}`, 'DELETE');
      setToDelete(null);
      setNotice(withCircuit ? 'Média et circuit supprimés.' : 'Média supprimé.');
      refresh();
    } catch (err) {
      setDeleteError(err?.message || 'Suppression impossible. Réessayez.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilter(f.id);
                  setAlbumFilter('all');
                }}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  active
                    ? 'bg-slate-900 text-white shadow'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {f.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {counts[f.id]}
                </span>
              </button>
            );
          })}
        </div>

        {!showAlbums && (
          <button
            type="button"
            onClick={() => setForm({ mode: 'create' })}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <PlusIcon />
            Ajouter un média
          </button>
        )}
      </div>

      {/* Photos / Albums switch (gallery only) */}
      {filter === 'gallery' && (
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Affichage de la galerie">
          {[
            ['photos', 'Photos'],
            ['albums', `Albums (${albums.length})`],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={galleryView === id}
              onClick={() => setGalleryView(id)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                galleryView === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Album filter (gallery photos only) */}
      {filter === 'gallery' && galleryView === 'photos' && albumsWithPhotos.length > 0 && (
        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-slate-400">Album</span>
          {[{ _id: 'all', name: 'Tous les albums' }, ...albumsWithPhotos].map((a) => {
            const active = albumFilter === a._id;
            return (
              <button
                key={a._id}
                type="button"
                onClick={() => setAlbumFilter(a._id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  active
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {a.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Notice */}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {/* States */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="animate-pulse overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <div className="h-44 bg-slate-200" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-1/3 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && loadError && (
        <div className="rounded-2xl bg-rose-50 p-6 text-center ring-1 ring-rose-200">
          <p className="text-sm font-medium text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Albums view */}
      {!loading && !loadError && showAlbums && (
        <AlbumsPanel
          albums={albums}
          search={search}
          onChanged={handleAlbumsChanged}
          onViewPhotos={(albumId) => {
            setAlbumFilter(albumId);
            setGalleryView('photos');
          }}
        />
      )}

      {/* Photos view: empty state */}
      {!loading && !loadError && !showAlbums && visible.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {items.length === 0 ? 'Aucun média pour le moment.' : 'Aucun média ne correspond à votre recherche.'}
          </p>
          {items.length === 0 && (
            <p className="mt-1 text-sm text-slate-500">
              Ajoutez votre première image ou vidéo avec le bouton « Ajouter un média ».
            </p>
          )}
        </div>
      )}

      {/* Photos view: grid */}
      {!loading && !loadError && !showAlbums && visible.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((media) => {
            const albumName = albumNameById.get(media.albumId);
            return (
              <article
                key={media._id}
                className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg"
              >
                <div className="relative">
                  <MediaThumb media={media} className="h-44 w-full" />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                      CATEGORY_STYLE[media.category] ?? 'bg-slate-50 text-slate-700 ring-slate-200'
                    }`}
                  >
                    {CATEGORY_LABEL[media.category] ?? media.category}
                  </span>
                  {media.type === 'video' && (
                    <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                      <PlayIcon />
                      Vidéo
                    </span>
                  )}
                </div>

                <div className="space-y-3 p-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {media.altText || 'Sans titre'}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      Ordre : {media.sortOrder ?? 0}
                      {albumName ? ` · Album : ${albumName}` : ''}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ mode: 'edit', media })}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <EditIcon />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => openDelete(media)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <TrashIcon />
                      Supprimer
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / edit photo modal */}
      {form && (
        <MediaFormModal
          mode={form.mode}
          media={form.media}
          albums={albums}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Photo delete confirmation */}
      {toDelete && (
        <Modal title="Supprimer ce média ?" onClose={closeDelete} busy={deleting}>
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <MediaThumb media={toDelete} className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {toDelete.altText || 'Sans titre'}
                </p>
                <p className="text-xs text-slate-500">
                  {CATEGORY_LABEL[toDelete.category] ?? toDelete.category}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600">
              Le fichier sera supprimé définitivement de Cloudinary. Cette action est irréversible.
            </p>

            {toDelete.category === 'circuit' && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900 ring-1 ring-amber-200">
                <input
                  type="checkbox"
                  checked={withCircuit}
                  onChange={(e) => setWithCircuit(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-amber-300 text-rose-600 focus:ring-rose-400"
                />
                <span>
                  <span className="font-semibold">Supprimer aussi le circuit lié</span>
                  <span className="mt-0.5 block text-xs text-amber-800/80">
                    Si un circuit utilise cette image, il sera supprimé en même temps. Sans cette
                    option, la suppression est refusée tant que le circuit existe.
                  </span>
                </span>
              </label>
            )}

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
                {deleting ? 'Suppression…' : withCircuit ? 'Supprimer le média et le circuit' : 'Supprimer'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}