import { BergWeergave } from "@/components/berg/BergWeergave";
import { kwa } from "@/data/vakken";
import kwaSamenvatting from "@/data/vakken/kwa-samenvatting.json";

export default function Home() {
  return (
    <main className="flex h-dvh flex-col bg-slate-900">
      {/* Proefversie: we tonen voorlopig alleen de KWA-berg */}
      <BergWeergave vak={kwa} boek={kwaSamenvatting} />
    </main>
  );
}
