import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client';
import { Field, INPUT_CLASS, Modal, PlusIcon, TrashIcon } from './AdminUi';

const ENDPOINT = '/auth';

// Same rules as the server (the server always checks again)
const LIMITS = { usernameMin: 3, usernameMax: 40, passwordMin: 10, passwordMaxBytes: 72 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[\p{L}\p{N} ._-]+$/u;

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatLastLogin(value) {
  if (!value) return 'Jamais connecté';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} à ${time}`;
}

function getInitials(name) {
  const letters = String(name ?? '')
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]);
  return letters.join('').toUpperCase() || '?';
}

// Returns an error message or ''
function validatePassword(password) {
  if (password.length < LIMITS.passwordMin) {
    return `Le mot de passe doit contenir au moins ${LIMITS.passwordMin} caractères.`;
  }
  if (new TextEncoder().encode(password).length > LIMITS.passwordMaxBytes) {
    return 'Le mot de passe est trop long (72 octets au maximum).';
  }
  return '';
}

// 0 (empty) to 4 (strong)
function passwordScore(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= LIMITS.passwordMin) score += 1;
  if (password.length >= 14) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.max(score, 1);
}

const STRENGTH = [
  null,
  { label: 'Faible', bar: 'bg-rose-500', text: 'text-rose-600' },
  { label: 'Correct', bar: 'bg-amber-500', text: 'text-amber-600' },
  { label: 'Bon', bar: 'bg-emerald-400', text: 'text-emerald-600' },
  { label: 'Excellent', bar: 'bg-emerald-600', text: 'text-emerald-700' },
];

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function Avatar({ name, large = false }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700 ${
        large ? 'h-14 w-14 text-lg' : 'h-11 w-11 text-sm'
      }`}
    >
      {getInitials(name)}
    </span>
  );
}

function YouBadge() {
  return (
    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
      Vous
    </span>
  );
}

const KeyIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="8" cy="15" r="4" />
    <path d="M10.8 12.2L20 3M16 7l3 3M14 9l2 2" />
  </svg>
);

function PasswordInput({ value, onChange, visible, autoComplete, invalid, ...rest }) {
  return (
    <input
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete={autoComplete}
      aria-invalid={invalid || undefined}
      className={`${INPUT_CLASS} ${invalid ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-400/30' : ''}`}
      {...rest}
    />
  );
}

function StrengthMeter({ password }) {
  const score = passwordScore(password);
  if (!score) return null;
  const info = STRENGTH[score];
  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= score ? info.bar : 'bg-slate-200'}`} />
        ))}
      </div>
      <span className={`text-xs font-semibold ${info.text}`}>{info.label}</span>
    </div>
  );
}

function ShowPasswordToggle({ visible, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
      <input
        type="checkbox"
        checked={visible}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-400"
      />
      Afficher les mots de passe
    </label>
  );
}

function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
      {message}
    </p>
  );
}

function FormButtons({ busy, submitLabel, busyLabel, onCancel }) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
      >
        Annuler
      </button>
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {busy ? busyLabel : submitLabel}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */

function ChangePasswordDialog({ onClose, onDone }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;

    if (!current) return setError('Veuillez saisir votre mot de passe actuel.');
    const passwordError = validatePassword(next);
    if (passwordError) return setError(passwordError);
    if (next === current) return setError('Le nouveau mot de passe doit être différent de l’actuel.');
    if (next !== confirm) return setError('La confirmation ne correspond pas au nouveau mot de passe.');

    setBusy(true);
    setError('');
    try {
      await apiRequest(`${ENDPOINT}/change-password`, 'PUT', { currentPassword: current, newPassword: next });
      onDone('Votre mot de passe est modifié. Les autres appareils connectés à votre compte devront se reconnecter.');
    } catch (err) {
      setError(err?.message || 'La modification a échoué. Veuillez réessayer.');
      setBusy(false);
    }
  }

  return (
    <Modal title="Changer mon mot de passe" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Mot de passe actuel">
          <PasswordInput
            value={current}
            onChange={setCurrent}
            visible={visible}
            autoComplete="current-password"
            autoFocus
          />
        </Field>
        <Field label="Nouveau mot de passe" hint={`Au moins ${LIMITS.passwordMin} caractères.`}>
          <PasswordInput value={next} onChange={setNext} visible={visible} autoComplete="new-password" />
        </Field>
        <StrengthMeter password={next} />
        <Field label="Confirmer le nouveau mot de passe">
          <PasswordInput
            value={confirm}
            onChange={setConfirm}
            visible={visible}
            autoComplete="new-password"
            invalid={Boolean(confirm) && confirm !== next}
          />
        </Field>
        <ShowPasswordToggle visible={visible} onChange={setVisible} />
        <FormError message={error} />
        <FormButtons busy={busy} submitLabel="Modifier le mot de passe" busyLabel="Modification…" onCancel={onClose} />
      </form>
    </Modal>
  );
}

function AddAdminDialog({ onClose, onCreated }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;

    const name = username.trim();
    const mail = email.trim().toLowerCase();

    if (name.length < LIMITS.usernameMin || name.length > LIMITS.usernameMax || !USERNAME_PATTERN.test(name)) {
      return setError(
        `Le nom doit contenir entre ${LIMITS.usernameMin} et ${LIMITS.usernameMax} caractères (lettres, chiffres, espaces, points, tirets).`,
      );
    }
    if (!EMAIL_PATTERN.test(mail)) return setError('Veuillez indiquer une adresse email valide.');
    const passwordError = validatePassword(password);
    if (passwordError) return setError(passwordError);
    if (password !== confirm) return setError('La confirmation ne correspond pas au mot de passe.');

    setBusy(true);
    setError('');
    try {
      const data = await apiRequest(`${ENDPOINT}/admins`, 'POST', { username: name, email: mail, password });
      onCreated(data?.admin, name);
    } catch (err) {
      setError(err?.message || 'La création a échoué. Veuillez réessayer.');
      setBusy(false);
    }
  }

  return (
    <Modal title="Ajouter un administrateur" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nom">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={LIMITS.usernameMax}
            autoComplete="off"
            autoFocus
            className={INPUT_CLASS}
          />
        </Field>
        <Field label="Email" hint="Il servira à se connecter.">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
            className={INPUT_CLASS}
          />
        </Field>
        <Field
          label="Mot de passe"
          hint={`Au moins ${LIMITS.passwordMin} caractères. Transmettez-le à la personne en privé.`}
        >
          <PasswordInput value={password} onChange={setPassword} visible={visible} autoComplete="new-password" />
        </Field>
        <StrengthMeter password={password} />
        <Field label="Confirmer le mot de passe">
          <PasswordInput
            value={confirm}
            onChange={setConfirm}
            visible={visible}
            autoComplete="new-password"
            invalid={Boolean(confirm) && confirm !== password}
          />
        </Field>
        <ShowPasswordToggle visible={visible} onChange={setVisible} />
        <FormError message={error} />
        <FormButtons busy={busy} submitLabel="Créer le compte" busyLabel="Création…" onCancel={onClose} />
      </form>
    </Modal>
  );
}

function DeleteAdminDialog({ admin, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`${ENDPOINT}/admins/${admin._id}`, 'DELETE');
      onDeleted(admin);
    } catch (err) {
      setError(err?.message || 'La suppression a échoué. Veuillez réessayer.');
      setBusy(false);
    }
  }

  return (
    <Modal title="Supprimer cet administrateur ?" onClose={onClose} busy={busy}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-slate-600">
          <strong className="break-words text-slate-900">{admin.username}</strong> (
          <span className="break-all">{admin.email}</span>) ne pourra plus accéder au tableau de bord. Cette action est
          immédiate et définitive.
        </p>
        <FormError message={error} />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

/**
 * Dashboard section "Administrateurs": who can sign in, add or remove accounts,
 * and change your own password.
 *
 * Props:
 *  - search: optional text from the header search bar
 */
export default function AdminsSection({ search = '' }) {
  const [state, setState] = useState({ status: 'loading', admins: [], error: '' });
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState(null); // 'password' | 'add' | null
  const [toDelete, setToDelete] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await apiRequest(`${ENDPOINT}/admins`, 'GET');
        if (!cancelled) setState({ status: 'ready', admins: Array.isArray(data) ? data : [], error: '' });
      } catch (err) {
        if (!cancelled) {
          setState({
            status: 'error',
            admins: [],
            error: err?.message || 'Impossible de charger les administrateurs.',
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retry() {
    setState({ status: 'loading', admins: [], error: '' });
    setAttempt((value) => value + 1);
  }

  const { admins } = state;
  const me = admins.find((admin) => admin.isCurrent);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return admins;
    return admins.filter((admin) =>
      [admin.username, admin.email].some((f) =>
        String(f ?? '')
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [admins, search]);

  function passwordChanged(text) {
    setDialog(null);
    setNotice(text);
  }

  function created(admin, fallbackName) {
    setDialog(null);
    if (admin) setState((current) => ({ ...current, admins: [...current.admins, admin] }));
    setNotice(`Le compte de ${admin?.username ?? fallbackName} est créé. Cette personne peut maintenant se connecter.`);
  }

  function deleted(admin) {
    setToDelete(null);
    setState((current) => ({ ...current, admins: current.admins.filter((item) => item._id !== admin._id) }));
    setNotice(`Le compte de ${admin.username} est supprimé.`);
  }

  const canDelete = admins.length > 1;

  return (
    <section className="space-y-6">
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="shrink-0 text-xs font-semibold underline-offset-2 hover:underline"
          >
            Fermer
          </button>
        </div>
      )}

      {state.status === 'loading' && (
        <div className="grid grid-cols-1 gap-3" aria-busy="true" aria-label="Chargement">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
          ))}
        </div>
      )}

      {state.status === 'error' && (
        <div role="alert" className="rounded-2xl bg-white p-6 text-center ring-1 ring-slate-200">
          <p className="text-sm text-rose-700">{state.error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Réessayer
          </button>
        </div>
      )}

      {state.status === 'ready' && (
        <>
          {/* My account */}
          {me && (
            <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Mon compte</p>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <Avatar name={me.username} large />
                  <div className="min-w-0">
                    <p className="break-words text-base font-bold text-slate-900">{me.username}</p>
                    <p className="break-all text-sm text-slate-500">{me.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDialog('password')}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <KeyIcon />
                  Changer mon mot de passe
                </button>
              </div>
            </div>
          )}

          {/* All administrators */}
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Administrateurs <span className="text-slate-400">({admins.length})</span>
                </h2>
                <p className="text-sm text-slate-500">Les personnes qui peuvent se connecter à ce tableau de bord.</p>
              </div>
              <button
                type="button"
                onClick={() => setDialog('add')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
              >
                <PlusIcon />
                Ajouter un administrateur
              </button>
            </div>

            {visible.length === 0 ? (
              <p className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200">
                Aucun administrateur ne correspond à « {search.trim()} ».
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-3">
                {visible.map((admin) => (
                  <li
                    key={admin._id}
                    className="flex min-w-0 flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <Avatar name={admin.username} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="break-words font-semibold text-slate-900">{admin.username}</p>
                          {admin.isCurrent && <YouBadge />}
                        </div>
                        <p className="break-all text-sm text-slate-500">{admin.email}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          Créé le {formatDate(admin.createdAt)} · Dernière connexion :{' '}
                          {formatLastLogin(admin.lastLoginAt)}
                        </p>
                      </div>
                    </div>

                    {!admin.isCurrent && (
                      <button
                        type="button"
                        onClick={() => setToDelete(admin)}
                        disabled={!canDelete}
                        title={canDelete ? undefined : 'Impossible de supprimer le dernier administrateur'}
                        className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl px-3.5 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-40 sm:self-center"
                      >
                        <TrashIcon />
                        Supprimer
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {dialog === 'password' && <ChangePasswordDialog onClose={() => setDialog(null)} onDone={passwordChanged} />}
      {dialog === 'add' && <AddAdminDialog onClose={() => setDialog(null)} onCreated={created} />}
      {toDelete && <DeleteAdminDialog admin={toDelete} onClose={() => setToDelete(null)} onDeleted={deleted} />}
    </section>
  );
}
