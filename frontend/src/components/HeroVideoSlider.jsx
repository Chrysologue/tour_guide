import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';

export default function HeroVideoSlider() {
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const videoRef = useRef(null);

  useEffect(() => {
    async function fetchHeroVideos() {
      try {
        const data = await apiRequest('/medias?category=hero');
        const onlyVideos = Array.isArray(data)
          ? data.filter((item) => item.type === 'video')
          : [];
        setVideos(onlyVideos);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchHeroVideos();
  }, []);

  const handleVideoEnded = () => {
    if (videos.length === 0) return;

    // S'il n'y a qu'une seule vidéo, on la relance proprement
    if (videos.length === 1 && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
      return;
    }

    setCurrentIndex((prev) => (prev + 1) % videos.length);
  };

  const activeVideo = videos[currentIndex];

  return (
    <section
      id="top"
      className="relative h-[85vh] w-full overflow-hidden bg-[#2C1A0E] text-[#FBF7EF] flex items-center justify-center"
    >
      {!loading && !error && activeVideo && (
        <video
          ref={videoRef}
          key={activeVideo._id || activeVideo.url}
          src={activeVideo.url}
          autoPlay
          muted
          playsInline
          onEnded={handleVideoEnded}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Voile sombre pour garder le texte lisible sur la vidéo ou le fond de repli */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-[#2C1A0E]/85" />

      <div className="relative z-10 max-w-3xl mx-auto px-6 text-center">
        {/* <img
          src="/logo-malaso.jpg"
          alt="Malaso Voyageur"
          className="h-24 w-24 mx-auto mb-6 rounded-full object-cover border-2 border-[#FBF7EF]/80 shadow-lg"
        /> */}

        <p className="uppercase tracking-[0.25em] text-xs sm:text-sm text-amber-300 font-semibold">
          Agence locale à Antananarivo • Madagascar
        </p>

        {/* <h1 className="mt-3 text-4xl sm:text-6xl font-bold leading-tight">
          {activeVideo?.altText || 'Explorez notre île, guidés par ceux qui y vivent'}
        </h1> */}

        <p className="mt-4 text-base sm:text-lg text-stone-200 max-w-2xl mx-auto">
          Des itinéraires 100 % sur mesure à travers toute l’île-continent, hors des sentiers battus.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <a
            href="#circuits"
            className="px-6 py-3 rounded-full bg-[#C87D28] text-white font-semibold hover:bg-[#b06b1e] transition"
          >
            Explorer nos circuits
          </a>
          <a
            href="#apropos"
            className="px-6 py-3 rounded-full border border-[#FBF7EF]/60 text-[#FBF7EF] font-medium hover:bg-white/10 transition"
          >
            Découvrir l’esprit Malaso
          </a>
        </div>

        {loading && (
          <p className="mt-6 text-xs text-stone-300">Chargement des vidéos...</p>
        )}

        {!loading && videos.length > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {videos.map((vid, idx) => (
              <button
                key={vid._id || idx}
                type="button"
                aria-label={`Vidéo ${idx + 1}`}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx === currentIndex ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}