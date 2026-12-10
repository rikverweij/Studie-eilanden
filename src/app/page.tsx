import Link from "next/link";
import { VakKiezer } from "@/components/berg/VakKiezer";
import { boeken, vakken } from "@/data/vakken";

export default function Home() {
  return (
    <main className="relative flex h-dvh flex-col bg-slate-900">
      {/* Bovenin kies je het vak (KWA, OPS, ...); daaronder het eiland van dat vak */}
      <VakKiezer vakken={vakken} boeken={boeken} />

      {/* Gewone links naar de vakpagina's: zo kan Google die pagina's vinden */}
      <nav className="absolute bottom-3 right-3 hidden gap-2 text-xs text-slate-300 sm:flex">
        {vakken.map((v) => (
          <Link key={v.afkorting} href={`/${v.afkorting.toLowerCase()}`} className="rounded-full bg-slate-900/60 px-3 py-1 hover:text-white">
            Over {v.vak}
          </Link>
        ))}
      </nav>
    </main>
  );
}
