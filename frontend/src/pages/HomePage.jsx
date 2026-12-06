import { useEffect } from 'react';
import { useLocation } from 'react-router-dom'
import HeroVideoSlider from '../components/HeroVideoSlider';
import AboutSection from '../components/AboutSection';
import CircuitsSection from '../components/CircuitsSection';
import ReviewsSection from '../components/ReviewsSection';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function HomePage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;

    const target = document.querySelector(hash);
    if (target) {
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [hash]);

  useDocumentTitle('Accueil | Malaso Voyageur')

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FBF7EF]">
      <main className="flex-1">
        <HeroVideoSlider />
        <AboutSection />
        <CircuitsSection />
        <ReviewsSection />
      </main>
    </div>
  );
}