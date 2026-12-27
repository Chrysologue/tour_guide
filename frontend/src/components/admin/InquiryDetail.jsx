import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import InquiryReplyBox from './InquiryReplyBox';

const ENDPOINT = '/inquiries';

const STATUS_BADGE = {
  new: { label: 'Nouvelle', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  read: { label: 'Lue', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  replied: { label: 'Répondue', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  archived: { label: 'Archivée', className: 'bg-slate-50 text-slate-400 ring-slate-200' },
};

const TYPE_BADGE = {
  quote: { label: 'Demande de devis', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
  contact: { label: 'Message de contact', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
};

function formatFullDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' });
}

function formatShortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initialsOf(name) {
  const letters = String(name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('');
  return (letters || '?').toUpperCase();
}

function Badge({ badge }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badge.className}`}>{badge.label}</span>
  );
}

function Card({ title, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 ${className}`}>
      {title && <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h3>}
      {children}
    </section>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 lg:flex-col lg:gap-0.5">
      <dt className="text-xs font-medium text-slate-400">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium text-slate-800">{children}</dd>
    </div>
  );
}

const linkClass =
  'text-emerald-700 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded';

function BackButton({ onBack }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
      Retour aux demandes
    </button>
  );
}

/**
 * Detail of one request (quote or contact message).
 * Opening a new request marks it as read.
 *
 * Props:
 *  - id:     string        Id of the request
 *  - onBack: () => void    Back to the list
 */
export default function InquiryDetail({ id, onBack }) {
  const [state, setState] = useState({ status: 'loading', inquiry: null, error: '', errorStatus: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const inquiry = await apiRequest(`${ENDPOINT}/admin/${encodeURIComponent(id)}`, 'GET');
        if (cancelled) return;
        setState({ status: 'ready', inquiry, error: '', errorStatus: null });

        // A request you open is a request you have read
        if (inquiry.status === 'new') {
          try {
            await apiRequest(`${ENDPOINT}/${encodeURIComponent(id)}`, 'PUT', { status: 'read' });
            if (cancelled) return;
            setState((current) =>
              current.inquiry ? { ...current, inquiry: { ...current.inquiry, status: 'read' } } : current,
            );
            // The header bell refreshes its number whenever the window gets focus: ask it to do so now
            window.dispatchEvent(new Event('focus'));
          } catch {
            // Not serious: the request simply stays marked as new
          }
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            status: 'error',
            inquiry: null,
            error: err?.message || 'Impossible de charger la demande.',
            errorStatus: err?.status ?? null,
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  function retry() {
    setState({ status: 'loading', inquiry: null, error: '', errorStatus: null });
    setAttempt((n) => n + 1);
  }

  // After a reply is sent: show the new reply and the new status without reloading
  function handleReplied({ replies, status: newStatus }) {
    setState((current) =>
      current.inquiry ? { ...current, inquiry: { ...current.inquiry, replies, status: newStatus } } : current,
    );
  }

  const { status, inquiry, error, errorStatus } = state;

  /* ---------- Loading ---------- */
  if (status === 'loading') {
    return (
      <div className="space-y-6" role="status" aria-label="Chargement de la demande">
        <BackButton onBack={onBack} />
        <div className="animate-pulse space-y-4 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
          <div className="h-6 w-2/3 rounded bg-slate-200" />
          <div className="h-4 w-1/3 rounded bg-slate-100" />
          <div className="h-24 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  /* ---------- Error / not found ---------- */
  if (status === 'error') {
    const notFound = errorStatus === 404;
    return (
      <div className="space-y-6">
        <BackButton onBack={onBack} />
        <div role="alert" className="rounded-2xl bg-rose-50 p-6 text-center ring-1 ring-rose-200">
          <p className="text-sm font-medium text-rose-700">{notFound ? 'Cette demande n’existe plus.' : error}</p>
          {!notFound && (
            <button
              type="button"
              onClick={retry}
              className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Réessayer
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ---------- The request ---------- */
  const type = TYPE_BADGE[inquiry.type] ?? TYPE_BADGE.contact;
  const badge = STATUS_BADGE[inquiry.status] ?? STATUS_BADGE.read;
  const isQuote = inquiry.type === 'quote';
  const replies = inquiry.replies ?? [];

  return (
    <div className="space-y-6">
      <BackButton onBack={onBack} />

      {/* Header */}
      <header className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge badge={type} />
          <Badge badge={badge} />
        </div>
        <h2 className="mt-3 break-words text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
          {inquiry.subject}
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Reçue le <time dateTime={inquiry.createdAt}>{formatFullDate(inquiry.createdAt)}</time>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {/* Message */}
        <Card title="Message" className="lg:col-start-1 lg:row-start-1">
          <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-slate-800">{inquiry.message}</p>
        </Card>

        {/* Visitor and trip details (right column on large screens, under the message on small ones) */}
        <div className="space-y-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:sticky lg:top-6">
          <Card title="Contact">
            <div className="mb-4 flex items-center gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700"
                aria-hidden="true"
              >
                {initialsOf(inquiry.name)}
              </span>
              <p className="min-w-0 break-words text-base font-semibold text-slate-900">{inquiry.name}</p>
            </div>
            <dl className="space-y-3">
              <InfoRow label="Email">
                <a href={`mailto:${inquiry.email}`} className={linkClass}>
                  {inquiry.email}
                </a>
              </InfoRow>
              <InfoRow label="Téléphone">
                {inquiry.phone ? (
                  <a href={`tel:${inquiry.phone.replace(/\s+/g, '')}`} className={linkClass}>
                    {inquiry.phone}
                  </a>
                ) : (
                  <span className="font-normal text-slate-400">Non renseigné</span>
                )}
              </InfoRow>
            </dl>
          </Card>

          {isQuote && (
            <Card title="Voyage souhaité">
              <dl className="space-y-3">
                <InfoRow label="Circuit">
                  {inquiry.circuit?.slug ? (
                    <a
                      href={`/circuits/${encodeURIComponent(inquiry.circuit.slug)}`}
                      target="_blank"
                      rel="noreferrer"
                      className={linkClass}
                    >
                      {inquiry.circuit.title}
                    </a>
                  ) : (
                    <span>
                      {inquiry.circuitTitle || '—'}
                      <span className="ml-1 text-xs font-normal text-slate-400">(circuit retiré)</span>
                    </span>
                  )}
                </InfoRow>
                <InfoRow label="Voyageurs">
                  {inquiry.travelers ? (
                    inquiry.travelers
                  ) : (
                    <span className="font-normal text-slate-400">Non précisé</span>
                  )}
                </InfoRow>
                <InfoRow label="Période">
                  {inquiry.period ? inquiry.period : <span className="font-normal text-slate-400">Non précisée</span>}
                </InfoRow>
              </dl>
            </Card>
          )}
        </div>

        {/* Replies already sent */}
        <Card
          title={`Réponses envoyées${replies.length > 0 ? ` (${replies.length})` : ''}`}
          className="lg:col-start-1 lg:row-start-2"
        >
          {replies.length === 0 ? (
            <p className="text-sm text-slate-500">Vous n’avez pas encore répondu à cette demande.</p>
          ) : (
            <ol className="space-y-4">
              {replies.map((reply, index) => (
                <li key={reply._id ?? index} className="rounded-xl bg-emerald-50/60 p-4 ring-1 ring-emerald-100">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="min-w-0 break-words text-sm font-semibold text-slate-800">{reply.subject}</p>
                    <time dateTime={reply.sentAt} className="shrink-0 text-xs text-slate-500">
                      {formatShortDate(reply.sentAt)}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
                    {reply.message}
                  </p>
                  {reply.sentBy && <p className="mt-2 text-xs text-slate-400">Envoyée par {reply.sentBy}</p>}
                </li>
              ))}
            </ol>
          )}
        </Card>

        {/* Answer the visitor */}
        <div className="lg:col-start-1 lg:row-start-3">
          <InquiryReplyBox inquiry={inquiry} onReplied={handleReplied} />
        </div>
      </div>
    </div>
  );
}
