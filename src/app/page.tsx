import { BergWeergave } from "@/components/berg/BergWeergave";
import { kwa } from "@/data/vakken";

export default function Home() {
  return (
    <main className="flex h-dvh flex-col bg-slate-900">
      {/* Proefversie: we tonen voorlopig alleen de KWA-berg */}
      <BergWeergave vak={kwa} />
    </main>
  );
}
