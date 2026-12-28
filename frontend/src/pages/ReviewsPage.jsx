import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import Footer from '../components/Footer';
import ReviewDialog from '../components/ReviewDialog';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);

    async function loadAllApprovedReviews() {
      try {
        const data = await apiRequest('/reviews');
        setReviews(Array.isArray(data) ? data : []);
      } catch {
        setReviews([]);
      } finally {
        setLoading(false);
      }
    }

    loadAllApprovedReviews();
  }, []);

  useDocumentTitle('Avis voyageurs | Malaso Voyageur')

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7EF] text-[#3B2313]">
      {/* En-tête de la page */}
      <header className="bg-white border-b border-amber-900/15">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
              Malaso Voyageur • Témoignages
            </span>
            <h1 className="mt-1 text-3xl font-bold text-[#4A2C18]">
              Tous les avis de nos voyageurs
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[#C87D28] text-white text-sm font-semibold hover:bg-[#b06b1e] transition"
            >
              Laisser un avis
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-medium hover:bg-[#6B3F22] transition"
            >
              ← Retour à l’accueil
            </Link>
          </div>
        </div>
      </header>

      {/* Contenu principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-14">
        {loading && (
          <p className="text-sm text-[#7C5A3C]">Chargement de tous les avis...</p>
        )}

        {!loading && reviews.length === 0 && (
          <div className="rounded-3xl bg-white p-10 border border-amber-900/15 text-center max-w-xl mx-auto shadow-sm">
            <h2 className="text-xl font-bold text-[#4A2C18]">
              Aucun avis publié pour le moment
            </h2>
            <p className="mt-3 text-sm text-[#5C3D28] leading-relaxed">
              Nos voyageurs n’ont pas encore laissé d’avis validé. Soyez le premier à partager votre expérience avec Malaso Voyageur !
            </p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="inline-block mt-6 px-6 py-2.5 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-semibold hover:bg-[#6B3F22] transition"
            >
              Laisser un avis
            </button>
          </div>
        )}

        {!loading && reviews.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <article
                key={rev._id}
                className="rounded-2xl bg-white p-6 border border-amber-900/15 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-[#4A2C18]">{rev.customerName}</h2>
                    <span className="text-amber-500 text-sm shrink-0">
                      {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#5C3D28]">
                    {rev.comment}
                  </p>
                </div>

                {rev.createdAt && (
                  <p className="mt-5 pt-3 border-t border-amber-900/10 text-xs text-[#7C5A3C]">
                    {new Date(rev.createdAt).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />

      {dialogOpen && <ReviewDialog onClose={() => setDialogOpen(false)} />}
    </div>
  );
}