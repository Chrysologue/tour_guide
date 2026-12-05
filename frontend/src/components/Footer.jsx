import { Link } from 'react-router-dom';
import logo from '../assets/logo-malaso.jpeg';

/* ------------------------------------------------------------------
 * Edit the values below to change the footer. Contact details and social
 * links are placeholders: replace them with the real ones.
 * ------------------------------------------------------------------ */

const CONTACT = {
  phone: '+261 00 00 000 00',
  email: 'contact@exemple.com',
  address: 'Antananarivo, Madagascar',
  hours: 'Lundi – Samedi : 8h – 18h',
};

const SOCIAL_LINKS = [
  { label: 'Facebook', href: '#', icon: 'facebook' },
  { label: 'Instagram', href: '#', icon: 'instagram' },
  { label: 'WhatsApp', href: '#', icon: 'whatsapp' },
];

const EXPLORE_LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/circuits', label: 'Circuits' },
  { to: '/galerie', label: 'Galerie' },
  { to: '/avis', label: 'Avis voyageurs' },
  { to: '/faqs', label: 'Questions fréquentes' },
  { to: '/a-propos-contact', label: 'À propos & Contact' },
];

/* ---------- Icons ---------- */
function Icon({ children, className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  facebook: (
    <Icon>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </Icon>
  ),
  instagram: (
    <Icon>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </Icon>
  ),
  whatsapp: (
    <Icon>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </Icon>
  ),
  phone: (
    <Icon>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </Icon>
  ),
  mail: (
    <Icon>
      <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="m22 6-10 7L2 6" />
    </Icon>
  ),
  pin: (
    <Icon>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </Icon>
  ),
  clock: (
    <Icon>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </Icon>
  ),
  arrowRight: (
    <Icon className="h-4 w-4">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  ),
  arrowUp: (
    <Icon className="h-4 w-4">
      <path d="M12 19V5M5 12l7-7 7 7" />
    </Icon>
  ),
};

/* ---------- Small pieces ---------- */
function ColumnTitle({ children }) {
  return (
    <h3 className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
      <span className="h-px w-6 bg-[#C87D28]" aria-hidden="true" />
      {children}
    </h3>
  );
}

function ContactItem({ icon, children, href }) {
  const content = (
    <>
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-amber-300 ring-1 ring-white/10 transition group-hover:bg-[#C87D28] group-hover:text-white">
        {ICONS[icon]}
      </span>
      <span className="pt-1.5 text-sm leading-snug text-stone-300 transition group-hover:text-white">
        {children}
      </span>
    </>
  );

  return (
    <li>
      {href ? (
        <a href={href} className="group flex items-start gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
          {content}
        </a>
      ) : (
        <div className="group flex items-start gap-3">{content}</div>
      )}
    </li>
  );
}

/* ---------- Footer ---------- */
export default function Footer() {
  const year = new Date().getFullYear();
  const phoneHref = `tel:${CONTACT.phone.replace(/[^+\d]/g, '')}`;

  return (
    <footer className="relative overflow-hidden bg-[#2C1A0E] text-[#FBF7EF]">
      {/* Decorative background */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#3B2313] via-[#2C1A0E] to-[#1F1209]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-32 top-1/3 h-80 w-80 rounded-full bg-[#C87D28]/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-amber-300/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-6 pt-16 lg:px-10 lg:pt-20">
        {/* Call to action */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#C87D28] via-[#B8701F] to-[#8F5416] p-8 shadow-2xl shadow-black/30 sm:p-12">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-100">
                Prêt à partir ?
              </p>
              <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
                Votre voyage à Madagascar commence ici
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-amber-50/90 sm:text-base">
                Parlez-nous de vos envies : nous construisons avec vous un itinéraire sur mesure,
                loin des sentiers battus.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
              <Link
                to="/a-propos-contact"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2C1A0E] px-7 py-3.5 text-sm font-semibold text-[#FBF7EF] transition hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#B8701F]"
              >
                Planifier mon voyage
                {ICONS.arrowRight}
              </Link>
              <Link
                to="/circuits"
                className="inline-flex items-center justify-center rounded-full border border-white/50 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#B8701F]"
              >
                Voir nos circuits
              </Link>
            </div>
          </div>
        </div>

        {/* Main columns */}
        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-20">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-4">
              <img
                src={logo}
                alt="Logo Malaso Voyageur"
                className="h-16 w-16 rounded-full border border-amber-200/30 object-cover shadow-lg shadow-black/30"
              />
              <span>
                <span className="block text-lg font-bold tracking-wide">MALASO VOYAGEUR</span>
                <span className="block text-xs text-amber-200/80">Agence locale • Antananarivo</span>
              </span>
            </Link>

            <p className="mt-6 max-w-md text-sm leading-relaxed text-stone-300">
              Explorez notre île, guidés par ceux qui y vivent. Des itinéraires 100 % sur mesure à
              travers toute l’île-continent, pensés avec passion par une équipe locale.
            </p>

            <ul className="mt-8 flex items-center gap-3">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-stone-200 ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:bg-[#C87D28] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    {ICONS[social.icon]}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <nav aria-label="Liens du pied de page" className="lg:col-span-3 lg:col-start-7">
            <ColumnTitle>Explorer</ColumnTitle>
            <ul className="space-y-3 text-sm">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-2 text-stone-300 transition hover:text-amber-300 focus:outline-none focus-visible:text-amber-300"
                  >
                    <span
                      className="h-px w-0 bg-amber-300 transition-all duration-300 group-hover:w-3"
                      aria-hidden="true"
                    />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="lg:col-span-3">
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="space-y-4">
              <ContactItem icon="phone" href={phoneHref}>
                {CONTACT.phone}
              </ContactItem>
              <ContactItem icon="mail" href={`mailto:${CONTACT.email}`}>
                {CONTACT.email}
              </ContactItem>
              <ContactItem icon="pin">{CONTACT.address}</ContactItem>
              <ContactItem icon="clock">{CONTACT.hours}</ContactItem>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-stone-400">
            © {year} Malaso Voyageur. Tous droits réservés.
          </p>

          <p className="text-xs text-stone-500">
            Conçu et développé par{' '}
            <a
              href="https://github.com/Chrysologue"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-stone-300 transition hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-sm"
              aria-label="Voir le profil GitHub de Chrysologue Xyste Rabearson"
            >
              Chrysologue Xyste Rabearson
            </a>
          </p>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-stone-300 transition hover:border-amber-300 hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Retour en haut
            {ICONS.arrowUp}
          </button>
        </div>
      </div>
    </footer>
  );
}