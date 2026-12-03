import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function ReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    async function loadApprovedReviews() {
      try {
        const data = await apiRequest('/reviews');
        setReviews(Array.isArray(data) ? data : []);
      } catch {
        setReviews([]);
      } finally {
        setLoading(false);
      }
    }

    loadApprovedReviews();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    setFormError('');

    try {
      await apiRequest('/reviews', 'POST', {
        customerName,
        email,
        rating: Number(rating),
        comment,
      });
      setFeedback('Merci ! Votre avis a bien été envoyé et sera publié après validation.');
      setCustomerName('');
      setEmail('');
      setRating(5);
      setComment('');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const previewReviews = reviews.slice(0, 3);

  return (
    <section id="avis" className="py-20 bg-[#FBF7EF] text-[#3B2313] border-t border-amber-900/10">
      <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-12 gap-12">
        {/* Liste des avis approuvés */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
              Témoignages
            </span>
            <h2 className="mt-2 text-3xl font-bold text-[#4A2C18]">
              Ce que disent nos voyageurs
            </h2>
          </div>

          {loading && <p className="text-sm text-[#7C5A3C]">Chargement des avis...</p>}

          {!loading && previewReviews.length === 0 && (
            <p className="rounded-2xl bg-white p-6 border border-amber-900/15 text-sm text-[#5C3D28]">
              Aucun avis publié pour l’instant. Soyez le premier à partager votre expérience avec Malaso Voyageur !
            </p>
          )}

          {!loading && previewReviews.length > 0 && (
            <div className="space-y-4">
              {previewReviews.map((rev) => (
                <div
                  key={rev._id}
                  className="rounded-2xl bg-white p-6 border border-amber-900/15 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#4A2C18]">{rev.customerName}</h3>
                    <span className="text-amber-500 text-sm">
                      {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#5C3D28]">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2">
            <Link
              to="/avis"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#4A2C18] text-[#4A2C18] text-sm font-semibold hover:bg-[#4A2C18] hover:text-[#FBF7EF] transition"
            >
              Voir tous les avis →
            </Link>
          </div>
        </div>

        {/* Formulaire visiteur pour laisser un avis */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl p-8 border border-amber-900/15 shadow-sm space-y-4"
          >
            <h3 className="text-xl font-bold text-[#4A2C18]">
              Laisser un avis
            </h3>
            <p className="text-xs text-[#7C5A3C]">
              Votre retour sera affiché après modération par notre équipe.
            </p>

            <div>
              <label className="block text-sm font-medium mb-1">Votre nom</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Votre email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Note</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
              >
                <option value={5}>5 / 5 — Excellent</option>
                <option value={4}>4 / 5 — Très bien</option>
                <option value={3}>3 / 5 — Bien</option>
                <option value={2}>2 / 5 — Moyen</option>
                <option value={1}>1 / 5 — Décevant</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Votre message</label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
              />
            </div>

            {formError && <p className="text-xs text-red-600">{formError}</p>}
            {feedback && <p className="text-xs text-[#355E3B] font-medium">{feedback}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-semibold hover:bg-[#6B3F22] transition disabled:opacity-60"
            >
              {submitting ? 'Envoi en cours...' : 'Envoyer mon avis'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}