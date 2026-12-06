import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
const FAQ_ITEMS = [
  {
    question: 'Quelle est la meilleure période pour visiter Madagascar ?',
    answer:
      "Madagascar se visite presque toute l'année, mais la saison sèche (d'avril à novembre) est idéale pour parcourir l'ensemble de l'île. Les mois de septembre à novembre offrent des températures agréables, une nature en fleurs et de très bonnes conditions pour observer la faune. La saison des pluies (de janvier à mars) rend certaines pistes du Nord et de l'Ouest impraticables.",
  },
  {
    question: 'Vos circuits sont-ils vraiment 100 % personnalisables ?',
    answer:
      "Oui, totalement. Les itinéraires présentés sur notre site sont des sources d'inspiration. Nous adaptons la durée, les étapes, le rythme de route et le niveau d'hébergement selon vos envies, votre condition physique et votre budget.",
  },
  {
    question: 'Comment se déroulent les déplacements sur place ?',
    answer:
      "Vous voyagez à bord de véhicules confortables et régulièrement entretenus, les 4X4 indispensables pour aborder les pistes malgaches en toute sécurité, les minibus ou van pour le confort des familles ou groupes. Vous êtes accompagné par un chauffeur-guide francophone expérimenté qui connaît parfaitement les routes, les temps de trajet réels et les bonnes adresses locales.",
  },
  {
    question: 'Faut-il un visa pour entrer à Madagascar ?',
    answer:
      "Oui, un visa touristique est obligatoire pour les voyageurs internationaux. Il peut être obtenu directement à votre arrivée à l'aéroport international d'Antananarivo (ou de Nosy Be) pour un séjour allant jusqu'à 90 jours, ou demandé en ligne avant le départ via le portail officiel e-Visa. Votre passeport doit être valable au moins 6 mois après la date de retour.",
  },
  {
    question: 'Quels sont les hébergements proposés ?',
    answer:
      "Nous sélectionnons des adresses de confiance adaptées à votre budget : des petits hôtels de charme et écolodges au cœur de la nature jusqu'aux établissements haut de gamme. Lors de certaines expéditions (comme la descente de la Tsiribihina), nous organisons également des bivouacs tout équipés sous les étoiles.\nNéanmoins si vous avez des préférences pour les hôtels nous les inscrirons dans vos itinéraires.",
  },
  {
    question: 'Madagascar est-il une destination adaptée aux enfants ?',
    answer:
      "Tout à fait. Les enfants adorent l'observation des lémuriens et des caméléons, les balades en pirogue et la découverte des plages. Lorsque vous voyagez en famille, nous ajustons les temps de route quotidiens pour éviter la fatigue et privilégions des étapes ludiques.",
  },
  {
    question: 'Comment se passe le paiement et la réservation ?',
    answer:
      "Une fois votre itinéraire validé ensemble, un acompte vous est demandé pour bloquer les réservations d'hôtels et le véhicule. Le solde est généralement réglé avant le départ ou à votre arrivée à Antananarivo selon les modalités convenues ensemble.",
  },
];

export default function FaqsPage() {
  const [openIndex, setOpenIndex] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const toggleItem = (index) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  useDocumentTitle('Questions fréquentes | Malaso Voyageur')
  return (
    <section className="max-w-4xl w-full mx-auto px-6 py-16 text-[#3B2313]">
      <div className="max-w-2xl">
        <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
          F A Q
        </span>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-[#4A2C18]">
          Foire aux questions
        </h1>
        <p className="mt-3 text-sm text-[#5C3D28] leading-relaxed">
          Tout ce qu’il faut savoir pour préparer sereinement votre voyage sur mesure à Madagascar avec Malaso Voyageur.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {FAQ_ITEMS.map((item, index) => {
          const isOpen = openIndex === index;
          const paragraphs = item.answer.split('\n');

          return (
            <div
              key={index}
              className="rounded-2xl bg-white border border-amber-900/15 overflow-hidden shadow-sm transition"
            >
              <button
                type="button"
                onClick={() => toggleItem(index)}
                aria-expanded={isOpen}
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-amber-900/5 transition"
              >
                <span className="font-semibold text-base sm:text-lg text-[#4A2C18]">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className="h-8 w-8 rounded-full bg-[#FBF7EF] border border-amber-900/15 flex items-center justify-center text-[#C87D28] text-xl font-bold leading-none shrink-0"
                >
                  {isOpen ? '−' : '+'}
                </span>
              </button>

              {isOpen && (
                <div className="px-6 pb-6 pt-4 border-t border-amber-900/10 text-sm text-[#5C3D28] leading-relaxed space-y-2.5">
                  {paragraphs.map((line, lineIdx) => (
                    <p key={lineIdx}>{line}</p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-3xl bg-white p-8 border border-amber-900/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-[#4A2C18]">
            Vous avez une autre question ?
          </h2>
          <p className="mt-1 text-sm text-[#5C3D28]">
            Découvrez nos itinéraires modulables ou contactez-nous pour créer votre circuit.
          </p>
        </div>
        <Link
          to="/#circuits"
          className="self-start sm:self-auto shrink-0 px-6 py-2.5 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-semibold hover:bg-[#6B3F22] transition"
        >
          Voir nos circuits
        </Link>
      </div>
    </section>
  );
}