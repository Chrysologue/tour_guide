export default function AboutSection() {
  const philosophieItems = [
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

  const organisationItems = [
    {
      title: 'Un chauffeur-guide dédié',
      description: 'Mis à disposition pendant tout votre voyage.',
      icon: (
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 14.5V21M9.6 11H3.2M14.4 11h6.4" />
        </>
      ),
    },
    {
      title: 'Des transferts coordonnés',
      description: 'D’une étape à l’autre, sans souci de logistique.',
      icon: (
        <>
          <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z" />
          <circle cx="12" cy="11" r="2" />
        </>
      ),
    },
    {
      title: 'Un planning global',
      description: 'Votre itinéraire jour après jour, adapté à votre rythme.',
      icon: (
        <>
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </>
      ),
    },
    {
      title: 'Les réservations d’hôtels',
      description: 'Des hébergements choisis selon votre niveau de confort.',
      icon: (
        <>
          <path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19M8 8h3M8 12h3M8 16h3" />
        </>
      ),
    },
  ];

  return (
    <section id="apropos" className="py-20 bg-[#FBF7EF] text-[#3B2313]">
      <div className="max-w-6xl mx-auto px-6 space-y-20">
        {/* Bloc 1 : À propos */}
        <div className="grid md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-7 space-y-5">
            <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
              À propos
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#4A2C18]">
              Le vrai visage de Madagascar, loin du tourisme standardisé
            </h2>
            <p className="leading-relaxed text-[#5C3D28]">
              Basée à Antananarivo, Madagascar, <strong>Malaso Voyageur</strong> est une agence de voyage locale née d’une passion profonde pour notre île-continent et d’une envie simple : vous faire découvrir le vrai visage de Madagascar, loin du tourisme standardisé.
            </p>
            <p className="leading-relaxed text-[#5C3D28]">
              Malaso prend en charge la mise à disposition d’un chauffeur, la coordination des transferts, le planning global et les réservations d’hôtels.
            </p>
            <p className="leading-relaxed text-[#5C3D28]">
              Notre agence conçoit des itinéraires entièrement modulables à travers toute l’île (Nord, Sud, Tsingy, Nosy Be, parcs nationaux et plages, Sainte-Marie) selon vos envies et votre niveau de confort — avec le sérieux de l’équipe, sa grande flexibilité et sa connaissance précise de l’état des pistes et des réalités du terrain.
            </p>
          </div>

          <div className="md:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-amber-900/15 shadow-sm">
            <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
              Tout est pris en charge
            </span>
            <h3 className="mt-2 text-xl font-bold text-[#4A2C18]">Ce que nous organisons pour vous</h3>

            <ul className="mt-6 space-y-5">
              {organisationItems.map((item) => (
                <li key={item.title} className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FBF7EF] text-[#C87D28] border border-amber-900/10">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </svg>
                  </span>
                  <div>
                    <p className="font-semibold text-[#4A2C18]">{item.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-[#5C3D28]">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-7 border-t border-amber-900/10 pt-5 text-center">
              <p className="font-semibold text-[#4A2C18]">
                « Explorez notre île, guidés par ceux qui y vivent »
              </p>
              <p className="mt-1 text-sm text-[#7C5A3C]">Antananarivo, Madagascar</p>
            </div>
          </div>
        </div>

        {/* Bloc 2 : Pourquoi "Malaso" ? */}
        <div className="rounded-3xl bg-[#4A2C18] text-[#FBF7EF] p-8 sm:p-12 shadow-md">
          <span className="text-xs uppercase tracking-widest font-semibold text-amber-300">
            Notre identité
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold">
            Pourquoi « Malaso » ?
          </h2>
          <p className="mt-4 leading-relaxed text-amber-50/90 text-base sm:text-lg">
            En oubliant le nom lui-même mais en nous penchant un peu plus dans la culture malgache, les <em>Malaso</em> évoquent ces hommes libres qui connaissent les pistes secrètes, les raccourcis oubliés et les recoins les plus sauvages des terres de l’intérieur. Pour nous, être des <strong>Malaso Voyageurs</strong>, c’est cultiver cet esprit d’exploration, de liberté et d’adaptation. C’est oser quitter le bitume pour vous emmener là où la nature est intacte et les rencontres sincères.
          </p>
        </div>

        {/* Bloc 3 : Notre philosophie du voyage */}
        <div id="philosophie" className="space-y-8">
          <div className="max-w-3xl">
            <span className="text-xs uppercase tracking-widest font-semibold text-[#C87D28]">
              100 % sur mesure
            </span>
            <h2 className="mt-2 text-3xl font-bold text-[#4A2C18]">
              Notre philosophie du voyage
            </h2>
            <p className="mt-3 leading-relaxed text-[#5C3D28]">
              Nous savons que Madagascar est une terre d’aventure où l’imprévu fait partie du charme, mais où la préparation fait toute la différence. C’est pourquoi nous concevons des voyages 100 % sur mesure :
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {philosophieItems.map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-6 border border-amber-900/15 shadow-sm"
              >
                <h3 className="text-lg font-bold text-[#4A2C18]">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5C3D28]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}