import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiRequest } from '../../api/client';
import { cloudinaryUrl, videoPosterUrl } from '../../utils/cloudinary';
import { Icon, Modal, INPUT_CLASS } from './AdminUi';

const MEDIA_ENDPOINT = '/medias';

/* ------------------------------------------------------------------ */
/* Thumbnail                                                           */
/* ------------------------------------------------------------------ */

function Thumb({ media, className = '' }) {
  if (media.type === 'video') {
    const poster = videoPosterUrl(media.url, 400);
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        {poster ? (
          <img src={poster} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <video src={media.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
        )}
        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Vidéo
        </span>
      </div>
    );
  }
  return (
    <img
      src={cloudinaryUrl(media.url, { width: 400 })}
      alt={media.altText || 'Image'}
      loading="lazy"
      className={`bg-slate-100 object-cover ${className}`}
    />
  );
}

const mediaTitle = (media) => media.altText || 'Sans titre';

/* ------------------------------------------------------------------ */
/* Picker (modal)                                                      */
/* ------------------------------------------------------------------ */

function MediaPicker({ title, items, multiple, takenIds, remaining, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((m) => mediaTitle(m).toLowerCase().includes(q)) : items;
  }, [items, query]);

  function toggle(id) {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id);
      if (current.length >= remaining) return current;
      return [...current, id];
    });
  }

  // Rendered in a portal so the search field can never submit the outer editor form
  return createPortal(
    <Modal title={title} onClose={onClose} wide>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        placeholder="Rechercher par titre…"
        className={`${INPUT_CLASS} mb-4`}
      />

      {items.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-600 ring-1 ring-slate-200">
          Aucun média dans la catégorie « Circuit ». Enregistrez ce circuit, ajoutez vos images dans la section
          Médias (catégorie Circuit), puis revenez ici.
        </p>
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Aucun résultat.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {visible.map((media) => {
            const taken = takenIds.includes(media._id);
            const checked = selected.includes(media._id);
            return (
              <li key={media._id}>
                <button
                  type="button"
                  disabled={taken}
                  onClick={() => (multiple ? toggle(media._id) : onPick([media._id]))}
                  className={`group relative block w-full overflow-hidden rounded-xl text-left ring-2 transition focus:outline-none focus-visible:ring-emerald-400 ${
                    checked ? 'ring-emerald-500' : 'ring-transparent hover:ring-slate-300'
                  } ${taken ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <Thumb media={media} className="aspect-square w-full" />
                  <span className="block truncate bg-white px-2 py-1.5 text-xs text-slate-700">{mediaTitle(media)}</span>
                  {taken && (
                    <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Déjà ajoutée
                    </span>
                  )}
                  {checked && (
                    <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {multiple && (
        <div className="sticky -bottom-5 -mx-5 mt-4 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-5 py-3 backdrop-blur sm:-bottom-6 sm:-mx-6 sm:px-6">
          <span className="text-xs text-slate-500">{remaining} place(s) restante(s)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => onPick(selected)}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ajouter{selected.length > 0 ? ` (${selected.length})` : ''}
            </button>
          </div>
        </div>
      )}
    </Modal>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

const SMALL_BTN =
  'rounded-lg bg-white/95 px-2 py-1 text-xs font-semibold text-slate-700 shadow transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40';

export default function CircuitImagesCard({ coverId, galleryIds, onCoverChange, onGalleryChange, maxGallery }) {
  const [media, setMedia] = useState({ status: 'loading', items: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [picker, setPicker] = useState(null); // 'cover' | 'gallery' | null

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(`${MEDIA_ENDPOINT}?category=circuit`, 'GET');
        if (!cancelled) setMedia({ status: 'ready', items: Array.isArray(data) ? data : [] });
      } catch (err) {
        if (!cancelled) setMedia({ status: 'error', items: [], message: err?.message || 'Chargement impossible.' });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const mediaById = useMemo(() => new Map(media.items.map((m) => [m._id, m])), [media.items]);
  const cover = coverId ? mediaById.get(coverId) : null;
  const loading = media.status === 'loading';

  function reload() {
    setMedia({ status: 'loading', items: [] });
    setReloadKey((k) => k + 1);
  }

  function moveGallery(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= galleryIds.length) return;
    const next = [...galleryIds];
    [next[index], next[target]] = [next[target], next[index]];
    onGalleryChange(next);
  }

  function handlePick(ids) {
    if (picker === 'cover') onCoverChange(ids[0]);
    else onGalleryChange([...galleryIds, ...ids.filter((id) => !galleryIds.includes(id))].slice(0, maxGallery));
    setPicker(null);
  }

  return (
    <div className="space-y-6">
      {media.status === 'error' && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
          {media.message}
          <button type="button" onClick={reload} className="font-semibold underline">
            Réessayer
          </button>
        </p>
      )}

      {/* Cover */}
      <div className="space-y-2">
        <p className="text-sm font-medium text-slate-700">Image de couverture</p>
        {loading ? (
          <div className="aspect-video w-full animate-pulse rounded-2xl bg-slate-100" />
        ) : coverId ? (
          <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
            {cover ? (
              <Thumb media={cover} className="aspect-video w-full" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
                Image introuvable
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2.5">
              <span className="truncate text-sm text-slate-700">{cover ? mediaTitle(cover) : 'Image supprimée ou déplacée'}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPicker('cover')} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Changer
                </button>
                <button type="button" onClick={() => onCoverChange(null)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                  Retirer
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPicker('cover')}
            className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-sm font-medium text-slate-500 transition hover:border-emerald-400 hover:text-emerald-700"
          >
            <Icon className="h-7 w-7">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="11" r="2" />
              <path d="m21 16-5-5-8 8" />
            </Icon>
            Choisir l'image de couverture
          </button>
        )}
      </div>

      {/* Gallery */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Galerie photos</p>
          <span className="text-xs text-slate-400">
            {galleryIds.length}/{maxGallery}
          </span>
        </div>

        {galleryIds.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {galleryIds.map((id, index) => {
              const item = mediaById.get(id);
              return (
                <li key={id} className="relative overflow-hidden rounded-xl ring-1 ring-slate-200">
                  {loading ? (
                    <div className="aspect-square w-full animate-pulse bg-slate-100" />
                  ) : item ? (
                    <Thumb media={item} className="aspect-square w-full" />
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center bg-slate-100 px-2 text-center text-xs text-slate-500">
                      Média introuvable
                    </div>
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="absolute inset-x-1.5 bottom-7 flex justify-between gap-1">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveGallery(index, -1)} disabled={index === 0} className={SMALL_BTN} aria-label="Reculer">
                        ←
                      </button>
                      <button type="button" onClick={() => moveGallery(index, 1)} disabled={index === galleryIds.length - 1} className={SMALL_BTN} aria-label="Avancer">
                        →
                      </button>
                    </div>
                    <button type="button" onClick={() => onGalleryChange(galleryIds.filter((x) => x !== id))} className={`${SMALL_BTN} text-rose-600`} aria-label="Retirer">
                      ✕
                    </button>
                  </div>
                  <span className="block truncate bg-white px-2 py-1.5 text-xs text-slate-700">
                    {item ? mediaTitle(item) : '—'}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={() => setPicker('gallery')}
          disabled={galleryIds.length >= maxGallery}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Ajouter des photos
        </button>
      </div>

      {picker && (
        <MediaPicker
          title={picker === 'cover' ? 'Choisir la couverture' : 'Ajouter à la galerie'}
          items={picker === 'cover' ? media.items.filter((m) => m.type !== 'video') : media.items}
          multiple={picker === 'gallery'}
          takenIds={picker === 'gallery' ? galleryIds : []}
          remaining={maxGallery - galleryIds.length}
          onPick={handlePick}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
