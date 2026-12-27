import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiRequest } from '../../api/client';

// Same rules as the server (inquiryController.ts)
const LIMITS = { name: { min: 2, max: 100 }, message: { min: 10, max: 3000 }, period: 100, travelers: { min: 1, max: 50 } };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\-.\s]{5,30}$/;

const EMPTY_FORM = { name: '', email: '', phone: '', travelers: '', period: '', message: '', consent: false, website: '' };

const INPUT_BASE =
  'w-full rounded-xl border bg-white px-4 py-3 text-base text-[#3B2313] placeholder:text-[#7C5A3C]/50 transition focus:outline-none focus:ring-2 disabled:opacity-60';

// Returns an object { fieldName: message } (empty when everything is valid)
function validate(form) {
  const errors = {};

  const name = form.name.trim();
  if (name.length < LIMITS.name.min || name.length > LIMITS.name.max) errors.name = 'Veuillez indiquer votre nom.';

  const email = form.email.trim();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) errors.email = 'Veuillez indiquer une adresse email valide.';

  if (form.phone.trim() !== '' && !PHONE_PATTERN.test(form.phone.trim())) {
    errors.phone = 'Le numéro de téléphone est invalide.';
  }

  if (form.travelers !== '') {
    const count = Number(form.travelers);
    if (!Number.isInteger(count) || count < LIMITS.travelers.min || count > LIMITS.travelers.max) {
      errors.travelers = `Entre ${LIMITS.travelers.min} et ${LIMITS.travelers.max} voyageurs.`;
    }
  }

  if (form.period.trim().length > LIMITS.period) errors.period = `${LIMITS.period} caractères maximum.`;

  const message = form.message.trim();
  if (message.length < LIMITS.message.min || message.length > LIMITS.message.max) {
    errors.message = `Votre message doit contenir entre ${LIMITS.message.min} et ${LIMITS.message.max} caractères.`;
  }

  if (!form.consent) errors.consent = 'Veuillez accepter pour que nous puissions vous répondre.';

  return errors;
}

function Field({ id, label, optional = false, error, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-[#4A2C18]">
        {label}
        {optional && <span className="ml-1 font-normal text-[#7C5A3C]/70">(facultatif)</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Pop-up form to ask for a quote about one circuit.
 *
 * Props:
 *  - circuit: { _id, title }   The circuit the request is about
 *  - onClose: () => void
 */
export default function QuoteModal({ circuit, onClose }) {
  const uid = useId();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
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
      // Take the visitor to the first field with a problem
      const firstInvalid = dialogRef.current?.querySelector('[aria-invalid="true"]');
      // aria-invalid is applied on the next render, so look again right after it
      requestAnimationFrame(() => {
        (dialogRef.current?.querySelector('[aria-invalid="true"]') ?? firstInvalid)?.focus();
      });
      return;
    }

    setSending(true);
    setServerError('');

    try {
      await apiRequest('/inquiries', 'POST', {
        type: 'quote',
        circuitId: circuit._id,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        travelers: form.travelers === '' ? null : Number(form.travelers),
        period: form.period.trim(),
        message: form.message.trim(),
        consent: true,
        website: form.website, // hidden spam trap: always empty for real visitors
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
  // A field with a problem gets a red border
  const inputClass = (name) =>
    `${INPUT_BASE} ${
      errors[name]
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
        : 'border-amber-900/20 focus:border-[#C87D28] focus:ring-[#C87D28]/30'
    }`;
  const describedBy = (name) => (errors[name] ? `${idFor(name)}-error` : undefined);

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
        className="relative max-h-[94vh] w-full overflow-y-auto rounded-t-3xl bg-[#FBF7EF] shadow-2xl sm:max-w-xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-amber-900/10 bg-[#FBF7EF]/95 px-5 py-4 backdrop-blur sm:px-8 sm:py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C87D28]">Demande de devis</p>
            <h2 id={titleId} className="mt-1 text-lg font-bold leading-snug text-[#3B2313] sm:text-xl">
              {circuit.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            aria-label="Fermer"
            className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#7C5A3C] transition hover:bg-[#F4ECDD] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D28] disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {sent ? (
          /* ---------- Thank-you message ---------- */
          <div className="px-5 py-12 text-center sm:px-8" role="status">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 12 5 5 9-10" />
              </svg>
            </span>
            <h3 className="mt-5 text-xl font-bold text-[#3B2313]">Merci, votre demande est envoyée !</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#7C5A3C] sm:text-base">
              Nous avons bien reçu votre demande et nous vous répondrons par email très bientôt.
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
              Dites-nous ce que vous imaginez : nous préparons une proposition sur mesure et nous vous répondons par email.
            </p>

            <Field id={idFor('name')} label="Nom complet" error={errors.name}>
              <input
                ref={firstFieldRef}
                id={idFor('name')}
                type="text"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                maxLength={LIMITS.name.max}
                autoComplete="name"
                aria-invalid={invalid('name')}
                aria-describedby={describedBy('name')}
                disabled={sending}
                className={inputClass('name')}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id={idFor('email')} label="Email" error={errors.email}>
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

              <Field id={idFor('phone')} label="Téléphone" optional error={errors.phone}>
                <input
                  id={idFor('phone')}
                  type="tel"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  maxLength={30}
                  autoComplete="tel"
                  aria-invalid={invalid('phone')}
                  aria-describedby={describedBy('phone')}
                  disabled={sending}
                  className={inputClass('phone')}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id={idFor('travelers')} label="Nombre de voyageurs" optional error={errors.travelers}>
                <input
                  id={idFor('travelers')}
                  type="number"
                  inputMode="numeric"
                  min={LIMITS.travelers.min}
                  max={LIMITS.travelers.max}
                  value={form.travelers}
                  onChange={(e) => update('travelers', e.target.value)}
                  aria-invalid={invalid('travelers')}
                  aria-describedby={describedBy('travelers')}
                  disabled={sending}
                  className={inputClass('travelers')}
                />
              </Field>

              <Field id={idFor('period')} label="Période souhaitée" optional error={errors.period}>
                <input
                  id={idFor('period')}
                  type="text"
                  value={form.period}
                  onChange={(e) => update('period', e.target.value)}
                  maxLength={LIMITS.period}
                  placeholder="Ex. août 2027"
                  aria-invalid={invalid('period')}
                  aria-describedby={describedBy('period')}
                  disabled={sending}
                  className={inputClass('period')}
                />
              </Field>
            </div>

            <Field id={idFor('message')} label="Votre message" error={errors.message}>
              <textarea
                id={idFor('message')}
                rows={5}
                value={form.message}
                onChange={(e) => update('message', e.target.value)}
                maxLength={LIMITS.message.max}
                placeholder="Dates, envies, questions, budget…"
                aria-invalid={invalid('message')}
                aria-describedby={describedBy('message')}
                disabled={sending}
                className={`${inputClass('message')} resize-y`}
              />
            </Field>

            {/* Spam trap: hidden from visitors, bots fill it in */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor={idFor('website')}>Ne pas remplir</label>
              <input
                id={idFor('website')}
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => update('website', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={idFor('consent')} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#5C4029]">
                <input
                  id={idFor('consent')}
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => update('consent', e.target.checked)}
                  aria-invalid={invalid('consent')}
                  aria-describedby={describedBy('consent')}
                  disabled={sending}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-amber-900/30 accent-[#C87D28]"
                />
                <span>J’accepte que mes informations soient utilisées pour répondre à ma demande.</span>
              </label>
              {errors.consent && (
                <p id={`${idFor('consent')}-error`} className="text-sm text-rose-600">
                  {errors.consent}
                </p>
              )}
            </div>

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
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                  Envoi en cours…
                </>
              ) : (
                'Envoyer ma demande'
              )}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
