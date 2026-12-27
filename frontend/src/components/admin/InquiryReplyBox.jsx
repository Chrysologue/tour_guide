import { useState } from 'react';
import { apiRequest } from '../../api/client';

// Same limits as the server (inquiryController.ts)
const LIMITS = { subject: { min: 3, max: 150 }, message: { max: 5000 } };

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30 disabled:bg-slate-50 disabled:text-slate-500';

// "Demande de devis : X" becomes "Re: Demande de devis : X" (and "Re:" is never doubled)
function suggestedSubject(subject) {
  const base = String(subject ?? '').trim();
  const value = /^re\s*:/i.test(base) ? base : `Re: ${base}`;
  return value.slice(0, LIMITS.subject.max);
}

const NOTICE_STYLE = {
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200',
  error: 'bg-rose-50 text-rose-700 ring-rose-200',
};

/**
 * Box to answer a request by email.
 *
 * Props:
 *  - inquiry:    { _id, name, email, subject }
 *  - onReplied:  ({ replies, status }) => void   Called after the reply was sent and saved
 */
export default function InquiryReplyBox({ inquiry, onReplied }) {
  const [subject, setSubject] = useState(() => suggestedSubject(inquiry.subject));
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'success' | 'warning' | 'error', text }

  const subjectLength = subject.trim().length;
  const subjectValid = subjectLength >= LIMITS.subject.min && subjectLength <= LIMITS.subject.max;
  const messageValid = message.trim().length >= 1;
  const canSend = subjectValid && messageValid && !sending;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSend) return;

    setSending(true);
    setNotice(null);

    try {
      const data = await apiRequest(`/inquiries/${encodeURIComponent(inquiry._id)}/reply`, 'POST', {
        subject: subject.trim(),
        message: message.trim(),
      });

      setMessage('');
      setNotice(
        data?.delivered === false
          ? {
              type: 'warning',
              text: 'Mode test : la réponse est enregistrée, mais l’email n’a pas été envoyé (il est affiché dans le terminal du serveur).',
            }
          : { type: 'success', text: `Réponse envoyée à ${inquiry.email}.` },
      );
      onReplied({ replies: data?.replies ?? [], status: data?.status ?? 'replied' });
    } catch (err) {
      // The message stays in the box, so nothing typed is lost
      setNotice({ type: 'error', text: err?.message || 'Envoi impossible. Veuillez réessayer.' });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6" aria-labelledby="reply-title">
      <h3 id="reply-title" className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Répondre
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-500">À</span>
          <p className="break-all rounded-xl bg-slate-50 px-4 py-2.5 text-sm text-slate-700 ring-1 ring-slate-200">
            {inquiry.name} <span className="text-slate-400">&lt;{inquiry.email}&gt;</span>
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reply-subject" className="block text-xs font-medium text-slate-500">
            Objet
          </label>
          <input
            id="reply-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value.replace(/[\r\n]+/g, ' '))}
            maxLength={LIMITS.subject.max}
            disabled={sending}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="reply-message" className="block text-xs font-medium text-slate-500">
              Votre réponse
            </label>
            <span className="text-xs text-slate-400">
              {message.length}/{LIMITS.message.max}
            </span>
          </div>
          <textarea
            id="reply-message"
            rows={9}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={LIMITS.message.max}
            disabled={sending}
            placeholder={`Bonjour ${inquiry.name.split(' ')[0]},\n\n`}
            className={`${INPUT_CLASS} resize-y leading-relaxed`}
          />
          <p className="text-xs text-slate-400">
            Le message de la personne est ajouté automatiquement en bas de votre email.
          </p>
        </div>

        {notice && (
          <p
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-4 py-3 text-sm ring-1 ${NOTICE_STYLE[notice.type]}`}
          >
            {notice.text}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!canSend}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none sm:w-auto"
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
              <>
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
                  <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
                Envoyer la réponse
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
