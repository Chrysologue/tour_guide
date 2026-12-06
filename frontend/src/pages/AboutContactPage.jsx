import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import useDocumentTitle from '../hooks/useDocumentTitle';

const CONTACT_EMAIL = 'levoyageurdemadagascar@gmail.com';

const SUBJECT_OPTIONS = [
  'Information générale',
  'Itinéraire',
  'Prix',
  'Circuit sur mesure',
  'Réservation & disponibilité',
  'Hébergement & transport',
  'Autre demande',
];

const PHILOSOPHY_POINTS = [
  {
    title: 'Des itinéraires à votre rythme',
    description:
      "Que vous soyez adepte de treks sportifs dans les Tsingy, d'observation de la faune ou de détente face au lagon, nous adaptons chaque étape à vos envies et à votre budget.",
  },
  {
    title: 'Une connaissance pointue du terrain',
    description:
      'État des pistes, saisons, temps de trajet réels... Nous connaissons chaque région sur le bout des doigts pour garantir votre confort et votre sécurité.',
  },
  {
    title: 'Des compagnons de route passionnés',
    description:
      "Nos chauffeurs-guides ne se contentent pas de conduire. Ils sont vos ambassadeurs locaux, attentifs, flexibles et toujours prêts à partager l'histoire et les traditions de leur pays.",
  },
];

function buildMailtoUrl({ name, email, subject, message }) {
  const params = new URLSearchParams({
    subject: `[Malaso Voyageurs] ${subject} — ${name}`,
    body: [
      `Nom : ${name}`,
      `Email : ${email}`,
      `Sujet : ${subject}`,
      '',
      'Message :',
      message,
    ].join('\n'),
  });

  return `mailto:${CONTACT_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
}

export default function AboutContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [mailtoHref, setMailtoHref] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');
    setMailtoHref('');
    setFormError('');

    const payload = {
      name: name.trim(),
      email: email.trim(),
      subject,
      message: message.trim(),
    };

    try {
      await apiRequest('/inquiries', 'POST', payload);

      const mailUrl = buildMailtoUrl(payload);
      setMailtoHref(mailUrl);
      setFeedback(
        `Votre demande a bien été enregistrée. Ouverture de votre messagerie vers ${CONTACT_EMAIL}...`
      );

      setName('');
      setEmail('');
      setSubject(SUBJECT_OPTIONS[0]);
      setMessage('');

      window.location.href = mailUrl;
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  useDocumentTitle('À propos & Contact | Malaso Voyageur')
  return (
    <div className="max-w-6xl w-full mx-auto px-6 py-16 space-y-16 text-[#3B2313]">
      {/* À propos */}
      <section className="grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
            Malaso Voyageurs • Antananarivo
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#4A2C18]">
            À propos
          </h1>

          <p className="text-sm sm:text-base text-[#5C3D28] leading-relaxed">
            Basée à Antananarivo, Madagascar Malaso Voyageurs est une agence de voyage locale née d'une passion profonde pour notre île-continent et d'une envie simple : vous faire découvrir le vrai visage de Madagascar, loin du tourisme standardisé.
          </p>
          <p className="text-sm sm:text-base text-[#5C3D28] leading-relaxed">
            Malaso en charge la mise à disposition d'un chauffeur, la coordination des transferts, le planning global et les réservations d'hôtels.
          </p>
          <p className="text-sm sm:text-base text-[#5C3D28] leading-relaxed">
            Notre agence conçoit des itinéraires entièrement modulables à travers toute l'île (Nord, Sud, Tsingy, Nosy Be, parcs nationaux et plages, Sainte Marie) selon vos envies et votre niveau de confort.
          </p>
          <p className="text-sm sm:text-base text-[#5C3D28] leading-relaxed">
            Le sérieux de l'équipe, sa grande flexibilité et sa connaissance précise de l'état des pistes et des réalités du terrain.
          </p>
        </div>

        {/* Pourquoi "Malaso" ? */}
        <aside className="lg:col-span-5 rounded-3xl bg-white p-8 border border-amber-900/15 shadow-sm space-y-4">
          <span className="text-xs uppercase tracking-widest font-semibold text-[#355E3B]">
            Culture &amp; identité
          </span>
          <h2 className="text-2xl font-bold text-[#4A2C18]">
            Pourquoi "Malaso" ?
          </h2>
          <p className="text-sm text-[#5C3D28] leading-relaxed">
            En oubliant le nom elle-même mais en nous penchant un peu plus dans la culture malgache, les Malaso évoquent ces hommes libres qui connaissent les pistes secrètes, les raccourcis oubliés et les recoins les plus sauvages des terres de l'intérieur. Pour nous, être des Malaso Voyageurs, c'est cultiver cet esprit d'exploration, de liberté et d'adaptation. C'est oser quitter le bitume pour vous emmener là où la nature est intacte et les rencontres sincères.
          </p>
        </aside>
      </section>

      {/* Notre philosophie du voyage */}
      <section className="rounded-3xl bg-white p-8 sm:p-10 border border-amber-900/15 shadow-sm space-y-6">
        <div className="max-w-3xl space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#4A2C18]">
            Notre philosophie du voyage
          </h2>
          <p className="text-sm sm:text-base text-[#5C3D28] leading-relaxed">
            Nous savons que Madagascar est une terre d'aventure où l'imprévu fait partie du charme, mais où la préparation fait toute la différence. C'est pourquoi nous concevons des voyages 100 % sur mesure :
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {PHILOSOPHY_POINTS.map((point, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-[#FBF7EF] p-6 border border-amber-900/15 space-y-2.5"
            >
              <h3 className="font-bold text-[#4A2C18]">{point.title}</h3>
              <p className="text-sm text-[#5C3D28] leading-relaxed">
                {point.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact & coordonnées */}
      <section className="grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 rounded-3xl bg-white p-8 border border-amber-900/15 shadow-sm space-y-5">
          <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
            Contact
          </span>
          <h2 className="text-2xl font-bold text-[#4A2C18]">
            Nous joindre
          </h2>
          <p className="text-sm text-[#5C3D28] leading-relaxed">
            Écrivez-nous pour préparer votre itinéraire personnalisé ou poser vos questions.
          </p>

          <div className="space-y-3 text-sm pt-2 border-t border-amber-900/10">
            <div>
              <span className="block text-xs text-[#7C5A3C]">Localisation</span>
              <span className="font-semibold text-[#4A2C18]">
                Antananarivo, Madagascar
              </span>
            </div>

            <div>
              <span className="block text-xs text-[#7C5A3C]">Email</span>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-semibold text-[#4A2C18] hover:text-[#C87D28] transition"
              >
                {CONTACT_EMAIL}
              </a>
            </div>

            <div>
              <span className="block text-xs text-[#7C5A3C]">Téléphone (exemple)</span>
              <span className="font-semibold text-[#4A2C18]">
                +261 34 00 000 00
              </span>
            </div>

            <div>
              <span className="block text-xs text-[#7C5A3C]">Instagram (exemple)</span>
              <a
                href="https://instagram.com/malasovoyageur_exemple"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#4A2C18] hover:text-[#C87D28] transition"
              >
                @malasovoyageur_exemple
              </a>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl bg-white p-8 border border-amber-900/15 shadow-sm space-y-4"
        >
          <h3 className="text-xl font-bold text-[#4A2C18]">
            Envoyer un message
          </h3>

          <div>
            <label className="block text-sm font-medium mb-1">Votre nom</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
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
            <label className="block text-sm font-medium mb-1">Sujet</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#C87D28]"
            >
              {SUBJECT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Votre message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-amber-900/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C87D28]"
            />
          </div>

          {formError && <p className="text-xs text-red-600">{formError}</p>}

          {feedback && (
            <div className="space-y-1">
              <p className="text-xs text-[#355E3B] font-medium">{feedback}</p>
              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className="inline-block text-xs font-semibold text-[#C87D28] underline"
                >
                  Ouvrir l&apos;email vers {CONTACT_EMAIL}
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-full bg-[#4A2C18] text-[#FBF7EF] text-sm font-semibold hover:bg-[#6B3F22] transition disabled:opacity-60"
          >
            {submitting ? 'Envoi en cours...' : 'Envoyer'}
          </button>
        </form>
      </section>
    </div>
  );
}