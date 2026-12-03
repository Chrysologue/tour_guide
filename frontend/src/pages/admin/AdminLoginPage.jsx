import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await apiRequest('/auth/login', 'POST', {
        email: email.trim(),
        password,
      });

      // Redirige directement vers le tableau de bord après connexion
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Email ou mot de passe incorrect.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF7EF] text-[#3B2313] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 border border-amber-900/15 shadow-sm space-y-6">
        <div className="space-y-1 text-center">
          <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
            Malaso Voyageurs
          </span>
          <h1 className="text-2xl font-bold text-[#4A2C18]">
            Connexion Admin
          </h1>
          <p className="text-xs text-[#7C5A3C]">
            Connectez-vous pour accéder au tableau de bord.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Mot de passe</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-semibold hover:bg-[#6B3F22] transition disabled:opacity-60"
          >
            {submitting ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-amber-900/10">
          <Link
            to="/"
            className="text-xs text-[#7C5A3C] hover:text-[#4A2C18] transition"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </div>
  );
}