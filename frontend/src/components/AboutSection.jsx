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

  return (
    <section id="apropos" className="py-20 bg-[#FBF7EF] text-[#3B2313]">
      <div className="max-w-6xl mx-auto px-6 space-y-20">
        {/* Bloc 1 : À propos */}
        <div className="grid md:grid-cols-12 gap-10 items-center">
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

          <div className="md:col-span-5 bg-white rounded-3xl p-8 border border-amber-900/15 shadow-sm text-center">
            <img
              src="/logo-malaso.jpg"
              alt="Emblème Malaso Voyageur"
              className="w-48 h-48 mx-auto rounded-full object-cover shadow"
            />
            <p className="mt-5 font-semibold text-[#4A2C18]">
              « Explorez notre île, guidés par ceux qui y vivent »
            </p>
            <p className="mt-1 text-sm text-[#7C5A3C]">Antananarivo, Madagascar</p>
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