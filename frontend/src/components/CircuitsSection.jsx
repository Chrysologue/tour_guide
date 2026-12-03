import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

const FEATURED_FALLBACK_CIRCUIT = {
  _id: 'cote-est-pangalanes-sainte-marie',
  slug: 'cote-est-pangalanes-sainte-marie',
  location: 'Côte Est • Andasibe & Sainte-Marie',
  duration: 'Circuit sur mesure',
  isFeatured: true,
  title: 'Entre forêt tropicale, canal des Pangalanes et plages de l’océan Indien',
  description: [
    'Partez à la découverte de la côte Est de Madagascar, une région où la forêt tropicale rencontre l’océan Indien.',
    'De la capitale aux forêts luxuriantes d’Andasibe, en passant par les paysages paisibles du canal des Pangalanes, ce circuit vous plonge dans un Madagascar verdoyant, authentique et riche en biodiversité.',
    'Le voyage se poursuit jusqu’à Sainte-Marie, une île tropicale réputée pour ses plages, ses villages de pêcheurs, ses eaux turquoise et son atmosphère paisible.',
    'Entre randonnées en forêt, observation de la faune, navigation, découverte de la culture locale et détente balnéaire, ce circuit offre une belle combinaison de nature et d’évasion.',
  ],
  highlights: [
    'Le parc national d’Andasibe-Analamazaotra et sa forêt tropicale',
    'Observation des lémuriens, notamment de l’emblématique indri',
    'Découverte de la flore exceptionnelle de l’Est',
    'Le train de l’est entre Tamatave et Ankanin’ny nofy',
    'Navigation sur le canal des Pangalanes',
    'Rencontre avec les populations et découverte des villages de la côte Est',
    'Paysages tropicaux et plantations',
    'Observation des baleines à Sainte-Marie en saison',
    'Les plages et lagons de l’île Sainte-Marie',
    'Snorkeling, baignade et excursions en bateau',
    'Couchers de soleil sur l’océan Indien',
    'Histoire et patrimoine de Sainte-Marie',
    'Un voyage mêlant nature, culture, aventure douce et détente',
  ],
};

export default function CircuitsSection() {
  const [circuits, setCircuits] = useState([]);
  const [circuitMediaMap, setCircuitMediaMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAllHighlights, setShowAllHighlights] = useState(false);

  useEffect(() => {
    async function loadCircuitsAndMedia() {
      try {
        const [circuitsData, mediaData] = await Promise.all([
          apiRequest('/circuits'),
          apiRequest('/medias?category=circuit'),
        ]);

        const list = Array.isArray(circuitsData) ? circuitsData : [];
        const featured = list.filter((item) => item.isFeatured);
        setCircuits(featured.length > 0 ? featured : list);

        // Associe la première image trouvée à chaque circuitId
        if (Array.isArray(mediaData)) {
          const map = {};
          for (const item of mediaData) {
            if (item.circuitId && item.type === 'image' && !map[item.circuitId]) {
              map[item.circuitId] = item.url;
            }
          }
          setCircuitMediaMap(map);
        }
      } catch {
        setCircuits([]);
      } finally {
        setLoading(false);
      }
    }

    loadCircuitsAndMedia();
  }, []);

  const displayedCircuits =
    circuits.length > 0 ? circuits : [FEATURED_FALLBACK_CIRCUIT];

  return (
    <section
      id="circuits"
      className="py-20 bg-white text-[#3B2313] border-t border-amber-900/10"
    >
      <div className="max-w-6xl mx-auto px-6">
        <div className="max-w-2xl">
          <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
            Circuit à la une
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#4A2C18]">
            Nos circuits à Madagascar
          </h2>
          <p className="mt-3 text-[#5C3D28]">
            Des itinéraires choisis avec soin, modulables selon vos envies et votre rythme.
          </p>
        </div>

        {loading && (
          <p className="mt-10 text-sm text-[#7C5A3C]">Chargement des circuits...</p>
        )}

        {!loading && (
          <div className="mt-10 space-y-12">
            {displayedCircuits.map((circuit) => {
              const imageUrl = circuit.imageUrl || circuitMediaMap[circuit._id];

              const paragraphs = Array.isArray(circuit.description)
                ? circuit.description
                : String(circuit.description || '')
                    .split('\n')
                    .filter(Boolean);

              const highlights = Array.isArray(circuit.highlights)
                ? circuit.highlights
                : [];

              const visibleHighlights = showAllHighlights
                ? highlights
                : highlights.slice(0, 6);

              return (
                <article
                  key={circuit._id}
                  id={`circuit-${circuit.slug}`}
                  className="rounded-3xl bg-[#FBF7EF] border border-amber-900/15 overflow-hidden shadow-sm"
                >
                  {/* Emplacement photo du circuit (16:9) */}
                  <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-gradient-to-br from-[#4A2C18] via-[#6B3F22] to-[#355E3B]">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={circuit.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center text-center px-6 text-[#FBF7EF]">
                        <img
                          src="/logo-malaso.jpg"
                          alt="Malaso Voyageur"
                          className="h-20 w-20 rounded-full object-cover border-2 border-amber-200/40 shadow"
                        />
                        <span className="mt-3 text-xs uppercase tracking-widest text-amber-200/80">
                          Visuel du circuit à venir
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                    <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="px-3.5 py-1 rounded-full bg-black/50 backdrop-blur text-amber-200 text-xs font-semibold">
                        {circuit.location}
                      </span>
                      <span className="px-4 py-1 rounded-full bg-[#C87D28] text-white text-xs font-semibold">
                        {circuit.duration || 'Sur mesure'}
                      </span>
                    </div>

                    <div className="absolute bottom-5 left-6 right-6">
                      <h3 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                        {circuit.title}
                      </h3>
                    </div>
                  </div>

                  {/* Description & points forts */}
                  <div className="p-6 sm:p-10 grid lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-7 space-y-4 text-[#5C3D28] leading-relaxed">
                      {paragraphs.map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ))}
                    </div>

                    {highlights.length > 0 && (
                      <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-amber-900/15">
                        <h4 className="text-lg font-bold text-[#4A2C18]">
                          Les points forts du voyage
                        </h4>
                        <ul className="mt-4 space-y-2.5 text-sm text-[#5C3D28]">
                          {visibleHighlights.map((point, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span className="mt-1.5 h-2 w-2 rounded-full bg-[#C87D28] shrink-0" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>

                        {highlights.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setShowAllHighlights((prev) => !prev)}
                            className="mt-4 text-xs font-semibold text-[#C87D28] hover:underline"
                          >
                            {showAllHighlights
                              ? 'Voir moins'
                              : `Voir les ${highlights.length} points forts →`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}