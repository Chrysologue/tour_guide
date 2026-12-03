import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';

/**
 * Wraps admin pages. Asks the backend whether the login cookie is valid
 * (GET /auth/me, protected by verifyAdmin) and redirects to the login page if not.
 */
export default function ProtectedRoute({ children }) {
  // 'checking' | 'authenticated' | 'guest'
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        await apiRequest('/auth/me', 'GET');
        if (!cancelled) setStatus('authenticated');
      } catch {
        if (!cancelled) setStatus('guest');
      }
    }

    checkSession();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500"
          role="status"
          aria-label="Vérification de la session"
        />
      </div>
    );
  }

  if (status === 'guest') {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}
