import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/HomePage';
import GalleryPage from './pages/GalleryPage';
import AlbumPage from './pages/AlbumPage';
import ReviewsPage from './pages/ReviewsPage';
import FaqsPage from './pages/FaqsPage';
import AboutContactPage from './pages/AboutContactPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ProtectedRoute from './components/admin/ProtectedRoute';
import CircuitsPage from './pages/CircuitsPage';
import CircuitDetailPage from './pages/CircuitDetailPage';
import ScrollToTop from './components/ScrollToTop';

export default function App() {
  return (
    <BrowserRouter>
    <ScrollToTop />
      <Routes>
        {/* Routes partageant la Navbar et le Footer publics */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/galerie" element={<GalleryPage />} />
          <Route path="/galerie/:slug" element={<AlbumPage />} />
          <Route path="/avis" element={<ReviewsPage />} />
          <Route path="/faqs" element={<FaqsPage />} />
          <Route path="/circuits" element={<CircuitsPage />} />
          <Route path="/circuits/:slug" element={<CircuitDetailPage />} />
          <Route path="/a-propos-contact" element={<AboutContactPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
        </Route>

        {/* Tableau de bord administrateur (accessible uniquement une fois connecté) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
