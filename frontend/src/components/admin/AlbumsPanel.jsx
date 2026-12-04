import { useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import {
  Field,
  Modal,
  MediaThumb,
  PlusIcon,
  EditIcon,
  TrashIcon,
  INPUT_CLASS,
} from './AdminUi';

const ALBUM_ENDPOINT = '/albums';
const NAME_MAX = 80;
const DESCRIPTION_MAX = 300;

function coverOf(album) {
  return album.coverUrl
    ? { type: album.coverType, url: album.coverUrl, altText: album.name }
    : null;
}

function plural(count, one, many) {
  return `${count} ${count > 1 ? many : one}`;
}

/* ---------- Create / edit album ---------- */
function AlbumFormModal({ album, onClose, onSaved }) {
  const isEdit = Boolean(album);
  const [name, setName] = useState(album?.name ?? '');
  const [description, setDescription] = useState(album?.description ?? '');
  const [sortOrder, setSortOrder] = useState(String(album?.sortOrder ?? 0));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError("Le nom de l'album est obligatoire.");
      return;
    }
    if (!description.trim()) {
      setError('La description est obligatoire : elle apparaît sur la carte de l’album.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      sortOrder: Number(sortOrder) || 0,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`${ALBUM_ENDPOINT}/${album._id}`, 'PUT', payload);
      } else {
        await apiRequest(ALBUM_ENDPOINT, 'POST', payload);
      }
      onSaved(isEdit ? 'Album mis à jour.' : 'Album créé.');
    } catch (err) {
      setError(err?.message || 'Une erreur est survenue. Réessayez.');
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Modifier l'album" : 'Créer un album'} onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Nom de l'album">
          <input
            type="text"
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Nosy Be"
            autoFocus
            className={INPUT_CLASS}
          />
        </Field>

        <Field
          label="Description"
          hint={`${description.length}/${DESCRIPTION_MAX} · Affichée sur la carte de l'album dans la galerie.`}
        >
          <textarea
            value={description}
            maxLength={DESCRIPTION_MAX}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Ex. Plages de sable blanc et îlots du nord-ouest de Madagascar."
            className={`${INPUT_CLASS} resize-none`}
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

        {isEdit && album.name !== name.trim() && (
          <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200">
            Changer le nom change aussi l’adresse web de l’album dans la galerie.
          </p>
        )}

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
            disabled={saving}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Enregistrement…' : isEdit ? 'Enregistrer' : "Créer l'album"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- Delete album (and all its photos) ---------- */
function AlbumDeleteModal({ album, onClose, onDeleted, onFailed }) {
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const cover = coverOf(album);

  async function handleDelete() {
    if (confirm.trim() !== album.name) return;
    setDeleting(true);
    setError('');

    try {
      await apiRequest(`${ALBUM_ENDPOINT}/${album._id}`, 'DELETE', { confirmName: confirm.trim() });
      onDeleted(`Album « ${album.name} » supprimé (${plural(album.count, 'photo', 'photos')}).`);
    } catch (err) {
      setError(err?.message || 'Suppression impossible. Réessayez.');
      setDeleting(false);
      onFailed(); // some photos may already have been deleted: refresh the lists
    }
  }

  return (
    <Modal title="Supprimer cet album ?" onClose={onClose} busy={deleting}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
          {cover ? (
            <MediaThumb media={cover} className="h-16 w-16 shrink-0 rounded-xl" />
          ) : (
            <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-200" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{album.name}</p>
            <p className="text-xs text-slate-500">{plural(album.count, 'photo', 'photos')}</p>
          </div>
        </div>

        <p className="rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800 ring-1 ring-rose-200">
          {album.count > 0 ? (
            <>
              <span className="font-semibold">
                {album.count > 1 ? `${album.count} photos seront supprimées` : '1 photo sera supprimée'}{' '}
                définitivement
              </span>{' '}
              de Cloudinary et de la base de données, avec l’album.
            </>
          ) : (
            <span className="font-semibold">Cet album est vide et sera supprimé définitivement.</span>
          )}{' '}
          Cette action est irréversible.
        </p>

        <Field label={`Pour confirmer, tapez le nom de l'album : ${album.name}`}>
          <input
            type="text"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={album.name}
            autoComplete="off"
            autoFocus
            className={INPUT_CLASS}
          />
        </Field>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting || confirm.trim() !== album.name}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? 'Suppression…' : "Supprimer l'album et ses photos"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- Albums view ---------- */
/**
 * Props:
 *  - albums: [{ _id, name, slug, description, sortOrder, count, coverUrl, coverType }]
 *  - search: optional text filter
 *  - onChanged(message?): called after create / edit / delete so the parent reloads its data
 *  - onViewPhotos(albumId): jump to the photos of one album
 */
export default function AlbumsPanel({ albums, search = '', onChanged, onViewPhotos }) {
  const [form, setForm] = useState(null); // null | { album? }
  const [toDelete, setToDelete] = useState(null);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return albums.filter(
      (a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    );
  }, [albums, search]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Chaque album apparaît sous forme de carte dans la galerie publique.
        </p>
        <button
          type="button"
          onClick={() => setForm({})}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <PlusIcon />
          Créer un album
        </button>
      </div>

      {visible.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {albums.length === 0 ? 'Aucun album pour le moment.' : 'Aucun album ne correspond à votre recherche.'}
          </p>
          {albums.length === 0 && (
            <p className="mt-1 text-sm text-slate-500">
              Créez d’abord un album, puis ajoutez-y des photos depuis l’onglet Photos.
            </p>
          )}
        </div>
      )}

      {visible.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visible.map((album) => {
            const cover = coverOf(album);
            return (
              <article
                key={album._id}
                className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg"
              >
                {cover ? (
                  <MediaThumb media={cover} className="h-44 w-full" />
                ) : (
                  <div className="flex h-44 w-full items-center justify-center bg-slate-100 text-xs font-medium text-slate-400">
                    Aucune photo
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-slate-900">{album.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {plural(album.count, 'photo', 'photos')} · Ordre : {album.sortOrder}
                    </p>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600">{album.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewPhotos(album._id)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Voir les photos
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setForm({ album })}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <EditIcon />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(album)}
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

      {form && (
        <AlbumFormModal
          album={form.album}
          onClose={() => setForm(null)}
          onSaved={(message) => {
            setForm(null);
            onChanged(message);
          }}
        />
      )}

      {toDelete && (
        <AlbumDeleteModal
          album={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={(message) => {
            setToDelete(null);
            onChanged(message);
          }}
          onFailed={() => onChanged('')}
        />
      )}
    </div>
  );
}
