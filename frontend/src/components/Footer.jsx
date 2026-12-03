import logo from '../assets/logo-malaso.jpeg'
export default function Footer() {
  return (
    <footer className="bg-[#2C1A0E] text-[#FBF7EF] py-12">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={logo}
            alt="Logo Malaso Voyageur"
            className="h-14 w-14 rounded-full object-cover border border-amber-200/30"
          />
          <div>
            <p className="font-bold tracking-wide">MALASO VOYAGEUR</p>
            <p className="text-xs text-amber-200/80">
              Explorez notre île, guidés par ceux qui y vivent • Antananarivo, Madagascar
            </p>
          </div>
        </div>

        <p className="text-xs text-stone-400">
          © {new Date().getFullYear()} Malaso Voyageur. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}