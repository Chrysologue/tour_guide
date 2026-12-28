import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiRequest } from '../api/client';

const LIMITS = { name: { min: 2, max: 100 }, comment: { min: 10, max: 1000 } };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RATING_LABELS = { 1: 'Décevant', 2: 'Moyen', 3: 'Bien', 4: 'Très bien', 5: 'Excellent' };

const EMPTY_FORM = { customerName: '', email: '', rating: 5, comment: '' };

const INPUT_BASE =
  'w-full rounded-xl border bg-white px-4 py-3 text-base text-[#3B2313] placeholder:text-[#7C5A3C]/50 transition focus:outline-none focus:ring-2 disabled:opacity-60';

// Returns an object { fieldName: message } (empty when everything is valid)
function validate(form) {
  const errors = {};

  const name = form.customerName.trim();
  if (name.length < LIMITS.name.min || name.length > LIMITS.name.max)
    errors.customerName = 'Veuillez indiquer votre nom.';

  const email = form.email.trim();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) errors.email = 'Veuillez indiquer une adresse email valide.';

  const comment = form.comment.trim();
  if (comment.length < LIMITS.comment.min || comment.length > LIMITS.comment.max) {
    errors.comment = `Votre message doit contenir entre ${LIMITS.comment.min} et ${LIMITS.comment.max} caractères.`;
  }

  return errors;
}

function Field({ id, label, hint, error, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-[#4A2C18]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[#7C5A3C]/80">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

function StarIcon({ filled }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-9 w-9 transition-colors sm:h-8 sm:w-8 ${filled ? 'text-[#E0A024]' : 'text-[#4A2C18]/20'}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
    </svg>
  );
}

/**
 * Pop-up form to leave a review. The review is shown on the site after validation by the team.
 *
 * Props:
 *  - onClose: () => void
 */
export default function ReviewDialog({ onClose }) {
  const uid = useId();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [hoverRating, setHoverRating] = useState(0);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState('');
  const [sent, setSent] = useState(false);

  const dialogRef = useRef(null);
  const firstFieldRef = useRef(null);
  const closeRef = useRef(onClose);
  const sendingRef = useRef(false);

  useEffect(() => {
    closeRef.current = onClose;
    sendingRef.current = sending;
  });

  // Opening: lock the page scroll, listen to Escape, focus the first field, and give the focus back on close
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    firstFieldRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !sendingRef.current) closeRef.current();
    }
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    // The error of a field disappears as soon as the visitor edits it
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending) return;

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // aria-invalid is applied on the next render, so look for the first problem right after it
      requestAnimationFrame(() => {
        dialogRef.current?.querySelector('[aria-invalid="true"]')?.focus();
      });
      return;
    }

    setSending(true);
    setServerError('');

    try {
      await apiRequest('/reviews', 'POST', {
        customerName: form.customerName.trim(),
        email: form.email.trim(),
        rating: Number(form.rating),
        comment: form.comment.trim(),
      });
      setSent(true);
    } catch (err) {
      setServerError(err?.message || 'Une erreur est survenue. Veuillez réessayer.');
    } finally {
      setSending(false);
    }
  }

  const titleId = `${uid}-title`;
  const idFor = (name) => `${uid}-${name}`;
  const invalid = (name) => (errors[name] ? true : undefined);
  const describedBy = (name) => (errors[name] ? `${idFor(name)}-error` : undefined);
  // A field with a problem gets a red border
  const inputClass = (name) =>
    `${INPUT_BASE} ${
      errors[name]
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
        : 'border-amber-900/20 focus:border-[#C87D28] focus:ring-[#C87D28]/30'
    }`;

  const shownRating = hoverRating || form.rating;

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-6">
      {/* Dark backdrop: a click closes the form (unless it is being sent) */}
      <div
        className="absolute inset-0 bg-[#1A0F07]/70 backdrop-blur-sm"
        onClick={() => !sending && onClose()}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[94vh] w-full overflow-y-auto rounded-t-3xl bg-[#FBF7EF] shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-amber-900/10 bg-[#FBF7EF]/95 px-5 py-4 backdrop-blur sm:px-8 sm:py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C87D28]">Témoignage</p>
            <h2 id={titleId} className="mt-1 text-lg font-bold leading-snug text-[#3B2313] sm:text-xl">
              Laisser un avis
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            aria-label="Fermer"
            className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#7C5A3C] transition hover:bg-[#F4ECDD] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] disabled:opacity-50"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {sent ? (
          /* ---------- Thank-you message ---------- */
          <div className="px-5 py-12 text-center sm:px-8" role="status">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m5 12 5 5 9-10" />
              </svg>
            </span>
            <h3 className="mt-5 text-xl font-bold text-[#3B2313]">Merci pour votre avis !</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#7C5A3C] sm:text-base">
              Votre avis a bien été envoyé. Il sera publié après validation par notre équipe.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-8 rounded-full bg-[#4A2C18] px-7 py-3 text-sm font-semibold text-[#FBF7EF] transition hover:bg-[#6B3F22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] focus-visible:ring-offset-2"
            >
              Fermer
            </button>
          </div>
        ) : (
          /* ---------- Form ---------- */
          <form onSubmit={handleSubmit} noValidate className="space-y-5 px-5 py-6 sm:px-8 sm:py-7">
            <p className="text-sm leading-relaxed text-[#7C5A3C]">
              Partagez votre expérience avec Malaso Voyageur. Votre avis sera affiché après modération par notre équipe.
            </p>

            <Field id={idFor('customerName')} label="Votre nom" error={errors.customerName}>
              <input
                ref={firstFieldRef}
                id={idFor('customerName')}
                type="text"
                value={form.customerName}
                onChange={(e) => update('customerName', e.target.value)}
                maxLength={LIMITS.name.max}
                autoComplete="name"
                aria-invalid={invalid('customerName')}
                aria-describedby={describedBy('customerName')}
                disabled={sending}
                className={inputClass('customerName')}
              />
            </Field>

            <Field
              id={idFor('email')}
              label="Votre email"
              hint="Votre adresse ne sera pas affichée sur le site."
              error={errors.email}
            >
              <input
                id={idFor('email')}
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                maxLength={254}
                autoComplete="email"
                inputMode="email"
                aria-invalid={invalid('email')}
                aria-describedby={describedBy('email')}
                disabled={sending}
                className={inputClass('email')}
              />
            </Field>

            {/* Star rating: real radio buttons, so the keyboard arrows work too */}
            <fieldset disabled={sending} className="space-y-1.5">
              <legend className="mb-1.5 block text-sm font-semibold text-[#4A2C18]">Votre note</legend>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <div className="flex" onMouseLeave={() => setHoverRating(0)}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <label
                      key={value}
                      onMouseEnter={() => setHoverRating(value)}
                      className="relative -ml-0.5 cursor-pointer p-0.5 first:ml-0"
                    >
                      <input
                        type="radio"
                        name={idFor('rating')}
                        value={value}
                        checked={form.rating === value}
                        onChange={() => update('rating', value)}
                        className="peer sr-only"
                      />
                      <span className="block rounded-md peer-focus-visible:ring-2 peer-focus-visible:ring-[#C87D28]">
                        <StarIcon filled={value <= shownRating} />
                      </span>
                      <span className="sr-only">
                        {value} sur 5 : {RATING_LABELS[value]}
                      </span>
                    </label>
                  ))}
                </div>
                <span className="text-sm font-medium text-[#7C5A3C]" aria-hidden="true">
                  {shownRating} / 5 — {RATING_LABELS[shownRating]}
                </span>
              </div>
            </fieldset>

            <Field id={idFor('comment')} label="Votre message" error={errors.comment}>
              <textarea
                id={idFor('comment')}
                rows={5}
                value={form.comment}
                onChange={(e) => update('comment', e.target.value)}
                maxLength={LIMITS.comment.max}
                placeholder="Racontez-nous votre voyage…"
                aria-invalid={invalid('comment')}
                aria-describedby={describedBy('comment')}
                disabled={sending}
                className={`${inputClass('comment')} resize-y`}
              />
            </Field>

            {serverError && (
              <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C87D28] px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#C87D28]/25 transition hover:bg-[#b06b1e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2C18] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {sending ? (
                <>
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden="true"
                  />
                  Envoi en cours…
                </>
              ) : (
                'Envoyer mon avis'
              )}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
